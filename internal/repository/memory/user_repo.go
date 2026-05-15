package memory

import (
	"time"

	"v2/internal/domain/entity"
)

type InMemoryUserRepo struct {
	data map[int64]*entity.User
	next int64
}

func NewInMemoryUserRepo() *InMemoryUserRepo {
	return &InMemoryUserRepo{
		data: make(map[int64]*entity.User),
		next: 1,
	}
}

func (r *InMemoryUserRepo) GetByTelegramID(telegramID int64) (*entity.User, error) {
	for _, u := range r.data {
		if u.TelegramID == telegramID {
			return u, nil
		}
	}
	return nil, nil
}

func (r *InMemoryUserRepo) Save(user *entity.User) error {
	if user.ID == 0 {
		r.next++
		user.ID = r.next
	}
	r.data[user.ID] = user
	return nil
}

func (r *InMemoryUserRepo) ListAll() ([]*entity.User, error) {
	res := make([]*entity.User, 0, len(r.data))
	for _, u := range r.data {
		res = append(res, u)
	}
	return res, nil
}

// CreateDemoUser создаёт пользователя и возвращает его
func (r *InMemoryUserRepo) CreateDemoUser(timezone string) *entity.User {
	u := &entity.User{
		ID:         r.next + 1,
		TelegramID: r.next + 1000,
		Timezone:   timezone,
		CreatedAt:  time.Now().UTC(),
	}
	r.data[u.ID] = u
	r.next++
	return u
}
