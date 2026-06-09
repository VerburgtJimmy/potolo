package main

import (
	"os"
	"strconv"
	"time"
)

type Config struct {
	Addr        string
	DatabaseURL string
	TrustProxy  bool // behind nginx → read X-Forwarded-For
	SaltRotate  time.Duration
	GeoPath     string  // MaxMind GeoLite2 .mmdb (optional)
	RatePerSec  float64 // per-IP event rate (tokens/sec)
	Burst       float64 // per-IP event burst
}

func loadConfig() Config {
	return Config{
		Addr:        envOr("INGEST_ADDR", ":8081"),
		DatabaseURL: os.Getenv("DATABASE_URL"),
		TrustProxy:  os.Getenv("TRUST_PROXY") == "true",
		SaltRotate:  24 * time.Hour,
		GeoPath:     os.Getenv("MAXMIND_DB_PATH"),
		RatePerSec:  envFloat("INGEST_RATE", 50),
		Burst:       envFloat("INGEST_BURST", 100),
	}
}

func envFloat(k string, def float64) float64 {
	if v := os.Getenv(k); v != "" {
		if f, err := strconv.ParseFloat(v, 64); err == nil && f > 0 {
			return f
		}
	}
	return def
}

func envOr(k, def string) string {
	if v := os.Getenv(k); v != "" {
		return v
	}
	return def
}
