package main

import (
	"context"
	"flag"
	"fmt"
	"net"
	"os"
	"time"
)

func main() {
	host := flag.String("host", "localhost", "database host")
	port := flag.String("port", "5434", "database port")
	timeout := flag.Int("timeout", 60, "timeout seconds")
	flag.Parse()

	addr := net.JoinHostPort(*host, *port)
	ctx, cancel := context.WithTimeout(context.Background(), time.Duration(*timeout)*time.Second)
	defer cancel()

	fmt.Printf("Waiting for TCP %s (timeout %ds)...\n", addr, *timeout)
	for {
		select {
		case <-ctx.Done():
			fmt.Fprintf(os.Stderr, "timeout waiting for %s\n", addr)
			os.Exit(1)
		default:
			conn, err := net.DialTimeout("tcp", addr, 2*time.Second)
			if err == nil {
				_ = conn.Close()
				fmt.Printf("Connected to %s\n", addr)
				os.Exit(0)
			}
			// wait a bit
			time.Sleep(1 * time.Second)
		}
	}
}

