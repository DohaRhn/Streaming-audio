const express = require("express");
const multer = require("multer");
const fs = require("fs");
const path = require("path");
const cors = require("cors");

const app = express();

app.use(cors());

const storage = multer.diskStorage({
  destination: "./uploads",
  filename: (req, file, cb) => {
    cb(null, Date.now() + "-" + file.originalname);
  },
});

const upload = multer({ storage });

app.post("/upload", upload.single("audio"), (req, res) => {
  res.json({
    message: "Upload réussi",
    file: req.file.filename,
  });
});

app.get("/songs", (req, res) => {
  const songsData = fs.readFileSync("./songs.json");
  const songs = JSON.parse(songsData);

  res.json(songs);
});

app.get("/stream/:filename", (req, res) => {
  const filePath = path.join(__dirname, "uploads", req.params.filename);

  const stat = fs.statSync(filePath);
  const fileSize = stat.size;
  const range = req.headers.range;

  if (!range) {
    return res.status(400).send("Requires Range header");
  }

  const parts = range.replace(/bytes=/, "").split("-");
  const start = parseInt(parts[0], 10);
  const end = parts[1]
    ? parseInt(parts[1], 10)
    : fileSize - 1;

  const chunkSize = end - start + 1;

  const file = fs.createReadStream(filePath, { start, end });

  const head = {
    "Content-Range": `bytes ${start}-${end}/${fileSize}`,
    "Accept-Ranges": "bytes",
    "Content-Length": chunkSize,
    "Content-Type": "audio/mpeg",
  };

  res.writeHead(206, head);
  file.pipe(res);
});

app.get("/search", (req, res) => {
  const songsData = fs.readFileSync("./songs.json");
  const songs = JSON.parse(songsData);

  const keyword = req.query.title.toLowerCase();

  const results = songs.filter(song =>
    song.title.toLowerCase().includes(keyword)
  );

  res.json(results);
});

app.delete("/delete/:filename", (req, res) => {

  const filename = req.params.filename;

  const filePath = path.join(__dirname, "uploads", filename);

  if (fs.existsSync(filePath)) {
    fs.unlinkSync(filePath);
  }

  const songsData = fs.readFileSync("./songs.json");
  let songs = JSON.parse(songsData);

  songs = songs.filter(song => song.file !== filename);

  fs.writeFileSync("./songs.json", JSON.stringify(songs, null, 2));

  res.json({
    message: "Song deleted successfully"
  });

});

app.listen(3000, () => {
  console.log("Server running on port 3000");
});