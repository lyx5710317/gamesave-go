package api

import (
	"net/http"
	"strings"
	"testing"

	"github.com/opensave/opensave/internal/store"
)

func TestRejectMalformedBatchActions(t *testing.T) {
	ts := startTestServer(t)
	db := ts.daemon.Store
	if err := db.CreateGame(store.Game{ID: "one", Name: "One", SavePath: ts.saveDir, MaxManualSnapshots: 1}); err != nil {
		t.Fatal(err)
	}
	for _, id := range []string{"1", "2"} {
		if err := db.CreateSnapshot(store.Snapshot{ID: id, GameID: "one", BranchName: "main", Timestamp: id}); err != nil {
			t.Fatal(err)
		}
	}
	for path, bodies := range map[string][]string{
		"/api/games/untrack-bulk": {
			`{"ids":["one",42]}`, `{"all":true,"ids":["one"]}`, `{"all":true} {}`,
			`{"ids":["one",""]}`, `{"ids":["one"],"all":"false"}`,
		},
		"/api/snapshots/prune": {
			`null`, `{"preview":null}`, `{"preveiw":"missing"}`, `{} {}`,
			`{"applyDefaultToAll":null}`, `{"preview":"x","preview":null}`,
		},
	} {
		for _, body := range bodies {
			resp, err := http.Post(ts.base+path, "application/json", strings.NewReader(body))
			if err != nil {
				t.Fatal(err)
			}
			resp.Body.Close()
			if resp.StatusCode != http.StatusBadRequest {
				t.Errorf("%s %s returned %d", path, body, resp.StatusCode)
			}
		}
	}
	if _, err := db.GetGame("one"); err != nil {
		t.Fatal("malformed batch request removed the game")
	}
	if snaps, err := db.ListSnapshots("one", "main"); err != nil || len(snaps) != 2 {
		t.Fatal("malformed cleanup removed snapshots")
	}
	// The CLI can still prune immediately without a desktop preview.
	resp, result := ts.do(t, "POST", "/api/snapshots/prune", map[string]bool{"applyDefaultToAll": false})
	if resp.StatusCode != 200 || string(result["removed"]) != "1" {
		t.Fatal("CLI cleanup failed")
	}
}
