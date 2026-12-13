package api

import (
	"net/http"
	"strings"
	"testing"
)

func TestInvalidSettingsPatchDoesNotChangeCloudOrDevice(t *testing.T) {
	ts := startTestServer(t)
	db := ts.daemon.Store
	before, err := db.GetSettings()
	if err != nil {
		t.Fatal(err)
	}
	cloud, err := db.GetCloudConfig()
	if err != nil {
		t.Fatal(err)
	}
	for name, patch := range map[string]map[string]any{
		"bad relay":   {"relayUrl": "ws://relay.example.invalid", "cloudSync": map[string]any{"url": "other"}},
		"bad type":    {"cloudSync": map[string]any{"enabled": "yes", "url": "other"}},
		"bad headers": {"cloudSync": map[string]any{"headers": "not an object", "url": "other"}},
		"null header": {"cloudSync": map[string]any{"headers": `{"X-Example":null}`}},
	} {
		t.Run(name, func(t *testing.T) {
			patch["deviceName"] = "unsaved edit"
			resp, _ := ts.do(t, http.MethodPost, "/api/settings", patch)
			if resp.StatusCode != http.StatusBadRequest {
				t.Errorf("invalid settings returned %d", resp.StatusCode)
			}
			if now, err := db.GetCloudConfig(); err != nil || now.URL != cloud.URL || now.Enabled != cloud.Enabled || now.HeadersJSON != cloud.HeadersJSON {
				t.Error("invalid settings changed cloud configuration")
			}
			if now, err := db.GetSettings(); err != nil || now.DeviceName != before.DeviceName {
				t.Error("invalid settings changed device configuration")
			}
		})
	}
}

func TestSettingsRejectTrailingData(t *testing.T) {
	ts := startTestServer(t)
	resp, err := http.Post(ts.base+"/api/settings", "application/json", strings.NewReader(`{"deviceName":"unsaved edit"} {}`))
	if err != nil {
		t.Fatal(err)
	}
	resp.Body.Close()
	now, err := ts.daemon.Store.GetSettings()
	if resp.StatusCode != http.StatusBadRequest || err != nil || now.DeviceName == "unsaved edit" {
		t.Fatal("part of an invalid settings document was accepted")
	}
}

func TestCloudHeadersStayWithTheirDestination(t *testing.T) {
	for _, provider := range []string{"webhook", "webdav"} {
		t.Run(provider, func(t *testing.T) {
			ts := startTestServer(t)
			save := func(patch map[string]any, want string) {
				t.Helper()
				resp, _ := ts.do(t, "POST", "/api/settings", map[string]any{"cloudSync": patch})
				cfg, err := ts.daemon.Store.GetCloudConfig()
				if resp.StatusCode != 200 || err != nil || cfg.HeadersJSON != want || cfg.HeadersConfigured != (want != "{}") {
					t.Fatalf("unexpected header state, status %d, configured %t", resp.StatusCode, cfg.HeadersConfigured)
				}
			}
			const first = `{"X-Example":"first"}`
			const second = `{"X-Example":"second"}`
			save(map[string]any{"provider": provider, "url": "https://one.invalid/", "headers": first}, first)
			save(map[string]any{"url": "https://one.invalid/", "headers": "{}"}, first)
			save(map[string]any{"url": "https://two.invalid/", "headers": "{}"}, "{}")
			save(map[string]any{"url": "https://three.invalid/", "headers": second}, second)
			save(map[string]any{"url": "https://four.invalid/"}, "{}")
		})
	}
}
