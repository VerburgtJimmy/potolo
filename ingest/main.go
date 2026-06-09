package main

import (
	"context"
	"errors"
	"log"
	"net/http"
	"os/signal"
	"syscall"
	"time"

	"github.com/jackc/pgx/v5/pgxpool"
)

func main() {
	cfg := loadConfig()
	if cfg.DatabaseURL == "" {
		log.Fatal("DATABASE_URL is not set (see deploy/.env.example)")
	}

	rootCtx, stop := signal.NotifyContext(context.Background(), syscall.SIGINT, syscall.SIGTERM)
	defer stop()

	pool, err := pgxpool.New(rootCtx, cfg.DatabaseURL)
	if err != nil {
		log.Fatalf("db pool: %v", err)
	}
	defer pool.Close()

	salt := NewDailySalt()
	buffer := NewBuffer(pool)
	resolver := NewSiteResolver(pool)
	enricher := NewEnricher(cfg.GeoPath)
	defer enricher.Close()

	go salt.Run(rootCtx, cfg.SaltRotate)
	go buffer.Run(rootCtx)

	limiter := newIPLimiter(cfg.RatePerSec, cfg.Burst)

	srv := &Server{cfg: cfg, salt: salt, buffer: buffer, resolver: resolver, enricher: enricher, limiter: limiter}

	mux := http.NewServeMux()
	mux.HandleFunc("/api/event", srv.handleEvent)
	mux.HandleFunc("/script.js", srv.handleScript)
	mux.HandleFunc("/health", func(w http.ResponseWriter, _ *http.Request) {
		w.WriteHeader(http.StatusOK)
		_, _ = w.Write([]byte("ok"))
	})

	httpServer := &http.Server{
		Addr:         cfg.Addr,
		Handler:      mux,
		ReadTimeout:  5 * time.Second,
		WriteTimeout: 10 * time.Second,
		IdleTimeout:  60 * time.Second,
	}

	go func() {
		log.Printf("ingest listening on %s", cfg.Addr)
		if err := httpServer.ListenAndServe(); err != nil && !errors.Is(err, http.ErrServerClosed) {
			log.Fatalf("http server: %v", err)
		}
	}()

	<-rootCtx.Done()
	log.Println("shutting down: stop accepting, then flush buffer...")

	shutdownCtx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()
	if err := httpServer.Shutdown(shutdownCtx); err != nil {
		log.Printf("server shutdown: %v", err)
	}

	// Buffer drains + flushes on rootCtx cancellation; wait for it.
	select {
	case <-buffer.Done():
	case <-time.After(10 * time.Second):
		log.Println("buffer flush timed out")
	}
	log.Println("bye")
}
