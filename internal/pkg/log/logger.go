package log

import (
    "os"

    "github.com/sirupsen/logrus"
)

var L *logrus.Logger

func init() {
    L = logrus.New()
    L.SetOutput(os.Stdout)
    L.SetLevel(logrus.InfoLevel)
    L.SetFormatter(&logrus.TextFormatter{FullTimestamp: true})
}

// SetLevel allows to change log level programmatically
func SetLevel(level logrus.Level) {
    L.SetLevel(level)
}

