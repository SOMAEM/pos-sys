# Prompt: Generate a Diagram Explaining the Image Upload Process (Multer)

Copy the prompt below into your diagram tool / AI assistant.

---

## Prompt

You are a senior backend instructor teaching beginner students how image upload works in a Node.js + Express + MongoDB project. Create **clear, well-labeled diagrams** that explain the image upload flow step by step.

### Project context (use these exact names and paths)

The project is a POS (point-of-sale) system with this structure:

- `backend/index.js` — Express app entry point. Uses `express.json()`, CORS, connects to MongoDB via Mongoose, and registers route modules under `/api/...`.
- `backend/middleware/upload.js` — Multer configuration file.
- `backend/controller/uploadController.js` — contains `uploadImage(req, res)`.
- `backend/public/uploads/` — destination folder where image files are stored on disk.
- `backend/routes/` — currently has product, user, auth, category, customer, supplier, counter, sale, purchase routes.
- Uploaded images must be reachable as static files at `/public/uploads/<filename>`.

### How the upload code actually works

1. **Multer setup** (`middleware/upload.js`)
   - Loads `multer`, `path`, and `fs`.
   - Computes `uploadDir = path.join(__dirname, '../public/uploads')`.
   - Creates the folder if missing with `fs.mkdirSync(uploadDir, { recursive: true })`.
   - Uses `multer.diskStorage`:
     - `destination` saves files into `public/uploads`.
     - `filename` builds a unique name: `${Date.now()}-${Math.round(Math.random() * 1e9)}${extension}` (lowercased original extension), e.g. `1733456789012-482139572.png`.
   - `fileFilter` accepts only files whose MIME type starts with `image/`; otherwise returns an error `Only image files are allowed` with status `400`.
   - `limits: { fileSize: 2 * 1024 * 1024 }` = maximum **2 MB** per image.
   - Exports the configured `upload` middleware.

2. **Controller** (`controller/uploadController.js`)
   - `uploadImage` checks `req.file`. If missing, returns `400` with `Please choose an image file to upload`.
   - On success, builds the public URL:
     `${req.protocol}://${req.get("host")}/public/uploads/${req.file.filename}`
   - Returns `200` with `{ status: "success", data: { imageUrl } }`.
   - On unexpected errors, returns `500`.

3. **Intended request flow**
   - Client (browser/Postman) sends `POST` with `Content-Type: multipart/form-data`.
   - Multer parses the multipart body, validates type and size, writes the file to disk, and attaches metadata to `req.file`.
   - Controller reads `req.file.filename`, builds the URL, and returns it.
   - Client saves that URL (e.g., into the Product `imageUrl` field) and later loads it through a static `/public/uploads/...` path.

### Important teaching notes to show in the diagram

- The file is NOT stored in MongoDB. MongoDB only stores the URL string in `Product.imageUrl`; the binary image lives in `backend/public/uploads/`.
- `express.json()` does **not** parse `multipart/form-data`; Multer is required for that.
- Multer must run **before** the controller, as middleware: `router.post('/upload', upload.single('image'), uploadImage)`.
- For the returned URL to work, Express must serve the folder statically, e.g. `app.use('/public', express.static(path.join(__dirname, 'public')))`.
- In the current codebase the Multer middleware and `uploadImage` controller exist, but **no upload route is registered and the `public` folder is not served statically yet**. Show this as a "missing wiring" callout.

### What to produce

Produce **three diagrams**, each with a short caption and labeled arrows:

1. **High-level architecture diagram** — boxes for Browser/Postman, Express server, Multer middleware, `uploadController`, filesystem (`backend/public/uploads`), MongoDB, and static file serving. Show the image file going to disk and the URL going to the database.

2. **Sequence diagram** — actors: Client → Route (`upload.single('image')`) → Multer → File System → Controller → Client. Include the validation branches: wrong file type (400), file over 2 MB (400), no file selected (400), success (200 with `imageUrl`).

3. **Step-by-step flowchart** — from receiving the multipart request, through Multer storage `destination`/`filename`, `fileFilter`, size limit, saving to disk, setting `req.file`, calling `uploadImage`, building the URL, and responding. Mark the two "fix needed" steps: register the route and enable static serving.

### Style requirements

- Use simple beginner-friendly labels; expand each acronym on first use.
- Use color coding: client (blue), server/middleware (orange), storage (green), database (purple), errors (red).
- Show file paths and code snippets (e.g., `upload.single('image')`, `req.file.filename`, `2 * 1024 * 1024`) directly on the diagram.
- Keep each diagram self-contained, do not over-crowd arrows, and add a legend.
- Prefer **Mermaid** syntax so the diagrams render in Markdown, and also provide a short plain-text explanation under each diagram.
