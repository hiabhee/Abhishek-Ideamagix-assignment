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

### Restore the demo database

Start MongoDB locally on port 27017 and install MongoDB Database Tools. Place `ideamagix-demo-db.archive.gz` in the repository root. Make sure the local `ideamagix_demo` database is empty or doesn't exist, then run this command from the repository root.

```sh
mongorestore --uri="mongodb://127.0.0.1:27017" --archive="ideamagix-demo-db.archive.gz" --gzip --nsFrom="ideamagix_seed.*" --nsTo="ideamagix_demo.*" --stopOnError
```

Start the app with the restored database. Skip `npm run seed` because the archive already includes the demo accounts, three courses and six lectures.

```sh
DB_URL=mongodb://127.0.0.1:27017/ideamagix_demo bash dev.sh
```

Open [http://localhost:3000](http://localhost:3000) and sign in with one of the demo accounts below. As admin, open **Lectures** to see all six assignments. Each instructor sees two lectures under **My lectures**.

### Demo sign-in credentials

- **Admin** — username `admin`, password `admin@123`
- **Instructor** — username `rahul`, password `rahul@123`
- **Instructor** — username `priya`, password `priya@123`
- **Instructor** — username `neha`, password `neha@123`

### Optional setup without the archive

To start without scheduled lectures, copy `api/example.env` to `api/.env` and set `DB_URL` to an empty local development database. From the repository root, run the following commands.

```sh
(cd api && npm run seed)
bash dev.sh
```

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

### How we prevent lecture clashes

An instructor can teach only one lecture per day. For example, if Rahul already has a React lecture on January 1, the admin cannot assign him another lecture that day, even for a different course. Priya can still teach on January 1, and Rahul can teach again on January 2.

The [Lecture model](api/src/models/lecture.js) makes each instructor and date pair unique in MongoDB.

```js
schema.index({ instructor: 1, date: 1 }, { unique: true });
```

The same rule applies when creating or editing a lecture. Changing only the course is allowed. If an edit would double-book an instructor, the [API](api/src/api/schedule.js) returns `409 Conflict`, the admin sees an error, and the original lecture stays unchanged.

MongoDB also enforces this rule when two admins try to book the same instructor for the same day at the same time. Only one booking succeeds.
