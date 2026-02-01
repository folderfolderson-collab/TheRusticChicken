const express = require("express");
const fs = require("fs");
const path = require("path");
const multer = require("multer");
const cors = require("cors");

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, "../website")));

const DATA_DIR = path.join(__dirname, "../chirp");
const FEED_PATH = path.join(DATA_DIR, "feed.json");
const VENDORS_PATH = path.join(DATA_DIR, "vendors.json");
const PROFILES_PATH = path.join(DATA_DIR, "vendorProfiles.json");

const upload = multer({
    storage: multer.diskStorage({
        destination: (req, file, cb) => {
            cb(null, path.join(__dirname, "../website/uploads"));
        },
        filename: (req, file, cb) => {
            const unique = Date.now() + "-" + Math.round(Math.random() * 1e9);
            cb(null, unique + path.extname(file.originalname));
        }
    })
});

function readJSON(file) {
    if (!fs.existsSync(file)) {
        if (file === PROFILES_PATH) return {};
        return [];
    }
    const txt = fs.readFileSync(file, "utf8") || "";
    if (!txt.trim()) {
        if (file === PROFILES_PATH) return {};
        return [];
    }
    return JSON.parse(txt);
}

function writeJSON(file, data) {
    fs.writeFileSync(file, JSON.stringify(data, null, 2));
}

// ---------- LOGIN ----------
app.post("/api/login", (req, res) => {
    const { name, password } = req.body;
    const vendors = readJSON(VENDORS_PATH);
    const match = vendors.find(v => v.name === name && v.password === password);
    if (!match) return res.json({ success: false });
    res.json({ success: true, vendor: match });
});

// ---------- FEED ----------
app.get("/api/feed", (req, res) => {
    const feed = readJSON(FEED_PATH);
    res.json(feed.sort((a, b) => b.created - a.created));
});

// ---------- CREATE POST ----------
app.post("/api/create", upload.single("image"), (req, res) => {
    const feed = readJSON(FEED_PATH);

    const newPost = {
        id: Date.now(),
        vendor: req.body.vendor,
        title: req.body.title || "",
        price: req.body.price || "",
        image: req.file ? req.file.filename : null,
        sold: false,
        created: Date.now(),
        views: 0
    };

    feed.unshift(newPost);
    writeJSON(FEED_PATH, feed);
    res.json({ success: true, post: newPost });
});

// ---------- MARK SOLD ----------
app.post("/api/sold", (req, res) => {
    const feed = readJSON(FEED_PATH);
    const post = feed.find(p => p.id == req.body.id);
    if (post) post.sold = true;
    writeJSON(FEED_PATH, feed);
    res.json({ success: true });
});

// ---------- DELETE POST ----------
app.post("/api/delete", (req, res) => {
    let feed = readJSON(FEED_PATH);
    feed = feed.filter(p => p.id != req.body.id);
    writeJSON(FEED_PATH, feed);
    res.json({ success: true });
});

// ---------- VIEW COUNT ----------
app.post("/api/view", (req, res) => {
    const feed = readJSON(FEED_PATH);
    const post = feed.find(p => p.id == req.body.id);
    if (post) post.views++;
    writeJSON(FEED_PATH, feed);
    res.json({ success: true });
});

// ---------- PROFILES ----------
app.get("/api/profile/:vendor", (req, res) => {
    const profiles = readJSON(PROFILES_PATH);
    res.json(profiles[req.params.vendor] || {});
});

app.get("/api/profiles", (req, res) => {
    const profiles = readJSON(PROFILES_PATH);
    res.json(profiles);
});

app.post("/api/profile", upload.single("avatar"), (req, res) => {
    const profiles = readJSON(PROFILES_PATH);
    const vendor = req.body.vendor;
    if (!profiles[vendor]) profiles[vendor] = {};

    if (req.file) profiles[vendor].avatar = req.file.filename;
    if (req.body.quickPrices) {
        try {
            profiles[vendor].quickPrices = JSON.parse(req.body.quickPrices);
        } catch {
            profiles[vendor].quickPrices = [5, 10, 20];
        }
    }

    writeJSON(PROFILES_PATH, profiles);
    res.json({ success: true, profile: profiles[vendor] });
});

// ---------- AUTO CLEANUP ----------
setInterval(() => {
    let feed = readJSON(FEED_PATH);
    const cutoff = Date.now() - 24 * 60 * 60 * 1000;
    feed = feed.filter(p => !(p.sold && p.created < cutoff));
    writeJSON(FEED_PATH, feed);
}, 60000);

// ---------- START ----------
app.listen(3000, () => console.log("Rustic Chicken server running on port 3000"));
