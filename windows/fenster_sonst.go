//go:build !windows

package main

import (
	"fmt"
	"os"
	"os/signal"
)

func hinweis(t string) { fmt.Println(t) }

// Nur für Tests ohne Windows: Adresse ausgeben und warten
func fenster(url, ordner string) { fmt.Println(url); c := make(chan os.Signal, 1); signal.Notify(c, os.Interrupt); <-c }

var umschalten = func() {}

func nachVorn() bool { return false }
