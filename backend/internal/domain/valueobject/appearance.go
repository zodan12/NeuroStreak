package valueobject

import (
	"encoding/json"
	"unicode/utf8"

	pkger "v2/internal/pkg/errors"
)

const (
	BackgroundAurora   = "aurora"
	BackgroundSunset   = "sunset"
	BackgroundOcean    = "ocean"
	BackgroundForest   = "forest"
	BackgroundViolet   = "violet"
	BackgroundRose     = "rose"
	BackgroundMidnight = "midnight"
	BackgroundEmber    = "ember"

	PaletteCyan   = "cyan"
	PaletteViolet = "violet"
	PaletteRose   = "rose"
	PaletteAmber  = "amber"
	PaletteMint   = "mint"
	PaletteSky    = "sky"
)

// HabitAppearance — фон и палитра стекла карточки.
type HabitAppearance struct {
	Background string `json:"background"`
	Palette    string `json:"palette"`
}

func DefaultAppearance() HabitAppearance {
	return HabitAppearance{Background: BackgroundAurora, Palette: PaletteCyan}
}

func (a HabitAppearance) Normalized() HabitAppearance {
	out := a
	if out.Background == "" {
		out.Background = BackgroundAurora
	}
	if out.Palette == "" {
		out.Palette = PaletteCyan
	}
	return out
}

func (a HabitAppearance) Validate() error {
	a = a.Normalized()
	if !validBackground(a.Background) {
		return pkger.NewValidation("invalid appearance background")
	}
	if !validPalette(a.Palette) {
		return pkger.NewValidation("invalid appearance palette")
	}
	return nil
}

func validBackground(b string) bool {
	switch b {
	case BackgroundAurora, BackgroundSunset, BackgroundOcean, BackgroundForest,
		BackgroundViolet, BackgroundRose, BackgroundMidnight, BackgroundEmber:
		return true
	default:
		return false
	}
}

func validPalette(p string) bool {
	switch p {
	case PaletteCyan, PaletteViolet, PaletteRose, PaletteAmber, PaletteMint, PaletteSky:
		return true
	default:
		return false
	}
}

func AppearanceFromJSON(data []byte) (HabitAppearance, error) {
	if len(data) == 0 {
		return DefaultAppearance(), nil
	}
	var a HabitAppearance
	if err := json.Unmarshal(data, &a); err != nil {
		return HabitAppearance{}, pkger.NewValidation("invalid appearance json")
	}
	a = a.Normalized()
	if err := a.Validate(); err != nil {
		return HabitAppearance{}, err
	}
	return a, nil
}

func (a HabitAppearance) ToJSON() ([]byte, error) {
	return json.Marshal(a.Normalized())
}

func ValidateEmoji(emoji string) error {
	if emoji == "" {
		return nil
	}
	if utf8.RuneCountInString(emoji) > 4 {
		return pkger.NewValidation("emoji too long")
	}
	return nil
}
