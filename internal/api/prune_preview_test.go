package api

import (
	"github.com/opensave/opensave/internal/store"
	"net/http"
	"testing"
)

func TestDesktopPrunePreview(t *testing.T) {
	ts := startTestServer(t)
	db := ts.daemon.Store
	if err := db.CreateGame(store.Game{ID: "test", Name: "Game", SavePath: ts.saveDir, MaxManualSnapshots: 1, MaxSnapshots: 99}); err != nil {
		t.Fatal(err)
	}
	if err := db.CreateBranch("test", "conflict-spare"); err != nil {
		t.Fatal(err)
	}
	add := func(id, branch string, auto bool) {
		if err := db.CreateSnapshot(store.Snapshot{ID: id, GameID: "test", BranchName: branch, Timestamp: id, IsSystemAuto: auto}); err != nil {
			t.Fatal(err)
		}
	}
	add("1", "main", false)
	add("2", "main", false)
	add("3", "main", true)
	add("4", "conflict-spare", true)
	const preview = "/api/snapshots/prune-preview"
	const prune = "/api/snapshots/prune"
	_, p := ts.do(t, "GET", preview, nil)
	if string(p["snapshots"]) != "2" || string(p["games"]) != "1" || string(p["conflicts"]) != "1" || string(p["resets"]) != "0" {
		t.Fatalf("plan %s", p)
	}
	_, reset := ts.do(t, "GET", preview+"?applyDefaultToAll=true", nil)
	if string(reset["resets"]) != "1" {
		t.Fatal("custom limits were not detected")
	}
	if _, err := db.GetSnapshot("1"); err != nil {
		t.Fatal(err)
	}
	res, _ := ts.do(t, "POST", prune, map[string]any{"preview": p["preview"], "applyDefaultToAll": true})
	if res.StatusCode != http.StatusConflict {
		t.Fatal("changed scope accepted")
	}
	add("5", "main", false)
	res, _ = ts.do(t, "POST", prune, map[string]any{"preview": p["preview"]})
	if res.StatusCode != http.StatusConflict {
		t.Fatal("stale preview accepted")
	}
	_, p = ts.do(t, "GET", preview, nil)
	res, result := ts.do(t, "POST", prune, map[string]any{"preview": p["preview"]})
	if res.StatusCode != 200 || string(result["removed"]) != "3" {
		t.Fatalf("result %s", result)
	}
	g, err := db.GetGame("test")
	if err != nil || g.MaxManualSnapshots != 1 || g.MaxSnapshots != 99 {
		t.Fatal("custom limits changed")
	}
	if _, err := db.GetSnapshot("3"); err != nil {
		t.Fatal(err)
	}
}
