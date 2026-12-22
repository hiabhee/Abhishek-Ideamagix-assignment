# Simple Lecture Management System

This is a simple MERN application that help manage your courses and lecture

2 kinds of users:
1. Admin
2. Instructor

### Functions of Admin and Instructor:
Admin :
- Create new courses
- Assign a lecture to Instructor

Instructor : 
- View all their lectures

Rules:
- 1 Instructor can be assigned to 1 lecture in a day

### Run locally

You’ll need Node.js with npm and access to a MongoDB database. From the repository root, install the dependencies:

```sh
cd api
npm install
cd ../client
npm install
cd ..
```

For a fresh setup, copy `api/example.env` to `api/.env` and set `DB_URL` to your development MongoDB connection string. Then seed the database and start both services:

```sh
cd api
npm run seed
cd ..
bash dev.sh
```

Open [http://localhost:3000](http://localhost:3000) for the React app. The API runs at [http://localhost:9000](http://localhost:9000) by default. The seed command creates demo users and courses and prints credentials for newly created users.

### Demo sign-in credentials

- **Admin** — username `admin`, password `admin@123`
- **Instructor** — username `rahul`, password `rahul@123`
- **Instructor** — username `priya`, password `priya@123`
- **Instructor** — username `neha`, password `neha@123`

### Testing

Run `npm test` from the `api` directory for the API smoke tests. To check scheduling locally, sign in as a seeded admin, assign an instructor a lecture, then try to assign that instructor another lecture on the same date. The second request should return `409 Conflict`. Sign in as the instructor to confirm the original lecture appears under **My lectures**.

### ArchitectureThe

It is a simple architecture with 
React for the frontend
MongoDB for the Database

![Architecture](architecture.png)



### APIs & Routes


#### Public routes

- **`GET /`** confirms the API server is running.
- **`GET /api/home`** returns a sample JSON response.
- **`POST /api/login`** verifies credentials and returns an account and bearer token.

#### Signed-in routes

- **`GET /api/my-lectures`** lists the signed-in user's assigned lectures by date.
- **`POST /api/logout`** revokes the current bearer token.

#### Admin-only routes

- **`GET /api/admin`** lists instructors, courses, and lectures for the admin dashboard.
- **`POST /api/courses`** creates a course with a unique name, level, description, and image URL.
- **`PUT /api/courses/:id`** edits a course.
- **`PATCH /api/courses/:id`** archives or restores a course.
- **`POST /api/instructors`** creates an instructor account.
- **`PUT /api/instructors/:id`** updates an instructor's name and username and optionally resets their password.
- **`PATCH /api/instructors/:id`** deactivates or reactivates an instructor account.
- **`POST /api/lectures`** assigns a lecture to an active instructor for an active course, with a limit of one lecture per instructor per day.
- **`PUT /api/lectures/:lectureId`** changes a lecture's course, instructor, or date.
- **`DELETE /api/lectures/:lectureId`** deletes a scheduled lecture.


### Database and models

The API connects to MongoDB through Mongoose using the `DB_URL` environment variable.

- **User** stores the name, unique username, password, and role (`admin` or `instructor`). Mongoose excludes the password field from query results by default.
- **Course** requires a name, level, description, and HTTP or HTTPS image URL.
- **Lecture** stores a date and references a Course and an instructor User by their MongoDB IDs. A unique compound index on `instructor` and `date` limits each instructor to one lecture per day.
- **Home** defines an optional `text` field for the sample home route, which currently returns hard-coded text.

### How we prevented the duplicate lecture assignments

The backend treats two lectures assigned to the same instructor on the same calendar date as a scheduling clash. The API requires a valid date in `YYYY-MM-DD` format, and the Lecture model defines a unique compound index on `instructor` and `date`:

```js
schema.index({ instructor: 1, date: 1 }, { unique: true });
```

MongoDB allows only one lecture for each instructor and date, even if the lectures are for different courses or two requests arrive at the same time. Different instructors can still have lectures on the same date.

When an admin submits a duplicate through `POST /api/lectures`, MongoDB rejects the insert with error code `11000`. The API returns `409 Conflict`, and the admin form displays “This instructor already has a lecture on that date.”

