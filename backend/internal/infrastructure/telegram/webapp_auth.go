package telegram

import (
	"crypto/hmac"
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"errors"
	"net/url"
	"sort"
	"strings"
)

// WebAppUser — данные пользователя из initData.
type WebAppUser struct {
	ID        int64  `json:"id"`
	FirstName string `json:"first_name"`
	LastName  string `json:"last_name"`
	Username  string `json:"username"`
	PhotoURL  string `json:"photo_url"`
}

// ValidateInitData проверяет подпись Telegram WebApp initData.
func ValidateInitData(initData, botToken string) (*WebAppUser, error) {
	if initData == "" {
		return nil, errors.New("empty init data")
	}
	if botToken == "" {
		return nil, errors.New("bot token not configured")
	}

	values, err := url.ParseQuery(initData)
	if err != nil {
		return nil, err
	}

	hash := values.Get("hash")
	if hash == "" {
		return nil, errors.New("hash missing")
	}
	values.Del("hash")

	var pairs []string
	for k := range values {
		pairs = append(pairs, k+"="+values.Get(k))
	}
	sort.Strings(pairs)
	dataCheckString := strings.Join(pairs, "\n")

	secretKey := hmac.New(sha256.New, []byte("WebAppData"))
	secretKey.Write([]byte(botToken))
	secret := secretKey.Sum(nil)

	mac := hmac.New(sha256.New, secret)
	mac.Write([]byte(dataCheckString))
	expected := hex.EncodeToString(mac.Sum(nil))
	if !hmac.Equal([]byte(expected), []byte(hash)) {
		return nil, errors.New("invalid init data signature")
	}

	userJSON := values.Get("user")
	if userJSON == "" {
		return nil, errors.New("user missing in init data")
	}

	var u WebAppUser
	if err := json.Unmarshal([]byte(userJSON), &u); err != nil {
		return nil, err
	}
	if u.ID == 0 {
		return nil, errors.New("invalid user id")
	}
	return &u, nil
}
