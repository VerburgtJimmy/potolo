package main

import (
	_ "embed"
	"net/http"
)

//go:embed script.js
var scriptJS []byte

// handleScript serves the tracking snippet. Site owners add:
//
//	<script defer data-domain="example.com" src="https://events.potolo.app/script.js"></script>
func (s *Server) handleScript(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Content-Type", "application/javascript; charset=utf-8")
	w.Header().Set("Cache-Control", "public, max-age=3600")
	_, _ = w.Write(scriptJS)
}
