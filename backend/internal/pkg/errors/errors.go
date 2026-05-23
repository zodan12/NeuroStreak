package pkgerrors

import "fmt"

type NotFoundError struct {
	Msg string
}

func (e NotFoundError) Error() string { return e.Msg }

func NewNotFound(msg string, args ...any) error {
	return NotFoundError{Msg: fmt.Sprintf(msg, args...)}
}

type ValidationError struct {
	Msg string
}

func (e ValidationError) Error() string { return e.Msg }

func NewValidation(msg string, args ...any) error {
	return ValidationError{Msg: fmt.Sprintf(msg, args...)}
}

type RepositoryError struct {
	Msg string
}

func (e RepositoryError) Error() string { return e.Msg }

func NewRepository(msg string, args ...any) error {
	return RepositoryError{Msg: fmt.Sprintf(msg, args...)}
}

type ConflictError struct {
	Code string
	Msg  string
}

func (e ConflictError) Error() string { return e.Msg }

func NewConflict(code, msg string, args ...any) error {
	return ConflictError{Code: code, Msg: fmt.Sprintf(msg, args...)}
}
