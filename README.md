# Tajik Vanilla Frontend

This is a non-React frontend for the Tajik Project backend. It uses plain HTML, CSS, and JavaScript.

## Run

```powershell
cd C:\Users\zionkim\OneDrive\Desktop\Tajik_project\Tajik_frontend\vanilla-app
npm.cmd start
```

Open:

```text
http://localhost:3000
```

The local server proxies browser requests from `/api/*` to `http://localhost:8080/*`, so the Spring backend should be running on port `8080`.

## Features

- User create, read, update, delete
- Post create, read, update, delete
- Selected user post count via `GET /post/number/{user_id}`
- Email list button via `GET /user/get_password`
