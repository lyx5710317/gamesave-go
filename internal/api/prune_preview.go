package api

import (
	"crypto/sha256"
	"fmt"
	"net/http"
	"sort"
	"strings"

	"github.com/opensave/opensave/internal/store"
)

type prunePlan struct {
	Preview   string `json:"preview"`
	Games     int    `json:"games"`
	Resets    int    `json:"resets"`
	Snapshots int    `json:"snapshots"`
	Conflicts int    `json:"conflicts"`
}

func (s *Server) handlePrunePreview(w http.ResponseWriter, r *http.Request) {
	plan, err := s.prunePreview(r.URL.Query().Get("applyDefaultToAll") == "true")
	if err != nil {
		writeError(w, http.StatusInternalServerError, "cannot review retention")
		return
	}
	w.Header().Set("Cache-Control", "no-store")
	writeJSON(w, http.StatusOK, plan)
}

// Use the store's split automatic/manual retention policy and count the
// inactive conflict branches swept by PruneAllGames only once.
func (s *Server) prunePreview(reset bool) (prunePlan, error) {
	var p prunePlan
	db := s.Daemon.Store
	games, err := db.ListGames()
	if err != nil {
		return p, err
	}
	sort.Slice(games, func(i, j int) bool { return games[i].ID < games[j].ID })
	settings, err := db.GetSettings()
	if err != nil {
		return p, err
	}
	sum := sha256.New()
	fmt.Fprintf(sum, "%t\n", reset)
	for _, g := range games {
		auto, manual := g.MaxSnapshots, g.MaxManualSnapshots
		if reset {
			auto, manual = settings.DefaultMaxSnapshots, settings.DefaultMaxManualSnapshots
			if auto != g.MaxSnapshots || manual != g.MaxManualSnapshots {
				p.Resets++
			}
		}
		fmt.Fprintf(sum, "%q %q %d %d %d %d\n", g.ID, g.ActiveBranch, g.MaxSnapshots, g.MaxManualSnapshots, auto, manual)
		branches, err := db.ListBranches(g.ID)
		if err != nil {
			return p, err
		}
		before := p.Snapshots + p.Conflicts
		for _, branch := range branches {
			var candidates []store.Snapshot
			if branch != g.ActiveBranch && strings.HasPrefix(branch, "conflict-") {
				p.Conflicts++
				fmt.Fprintf(sum, "drop %q\n", branch)
				candidates, err = db.ListSnapshots(g.ID, branch)
			} else {
				candidates, err = db.SnapshotsBeyondRetentionByKind(g.ID, branch, auto, manual)
			}
			if err != nil {
				return p, err
			}
			for _, snap := range candidates {
				fmt.Fprintf(sum, "%q %q\n", branch, snap.ID)
				p.Snapshots++
			}
		}
		if before != p.Snapshots+p.Conflicts {
			p.Games++
		}
	}
	p.Preview = fmt.Sprintf("%x", sum.Sum(nil))
	return p, nil
}
