let vendor = null;
let selectedFile = null;
let fullFeed = [];
let profilesMap = {};
let currentFilterVendor = "";
let currentSearch = "";
let currentSort = "newest";

const pages = {
    feed: document.getElementById("feedPage"),
    dashboard: document.getElementById("dashboardPage"),
    addItem: document.getElementById("addItemPage"),
    profile: document.getElementById("profilePage")
};

const activeFiltersEl = document.getElementById("activeFilters");

/* PAGE SWITCHING */
function showPage(pageKey) {
    Object.values(pages).forEach(p => p.classList.add("hidden"));
    pages[pageKey].classList.remove("hidden");
    sideMenu.classList.add("hidden");
}

/* MENU BEHAVIOR */
hamburger.onclick = () => {
    sideMenu.classList.toggle("hidden");
};

// Close menu on click-away
document.addEventListener("click", e => {
    if (!sideMenu.classList.contains("hidden")) {
        if (!sideMenu.contains(e.target) && e.target !== hamburger) {
            sideMenu.classList.add("hidden");
        }
    }
});

// Close menu on scroll
document.addEventListener("scroll", () => {
    sideMenu.classList.add("hidden");
});

// Close menu on touch scroll
document.addEventListener("touchmove", () => {
    sideMenu.classList.add("hidden");
});

/* NAVIGATION */
function goHome() {
    showPage("feed");
    window.scrollTo({ top: 0, behavior: "smooth" });
}

function openFilter() { filterModal.classList.remove("hidden"); }
function closeFilter() { filterModal.classList.add("hidden"); }

function openSearch() { searchModal.classList.remove("hidden"); }
function closeSearch() { searchModal.classList.add("hidden"); }

function openSort() { sortModal.classList.remove("hidden"); }
function closeSort() { sortModal.classList.add("hidden"); }

function openLogin() { loginModal.classList.remove("hidden"); }
function closeLogin() { loginModal.classList.add("hidden"); }

/* LOGIN */
function login() {
    fetch("/api/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            name: loginName.value,
            password: loginPass.value
        })
    })
    .then(r => r.json())
    .then(d => {
        if (!d.success) return alert("Invalid login");
        vendor = d.vendor;
        localStorage.setItem("vendor", JSON.stringify(vendor));
        loginModal.classList.add("hidden");
        enableVendorMenu();
        openDashboard();
    });
}

function logout() {
    localStorage.removeItem("vendor");
    vendor = null;
    disableVendorMenu();
    goHome();
}

function enableVendorMenu() {
    menuLogin.classList.add("hidden");
    menuDashboard.classList.remove("hidden");
    menuAddItem.classList.remove("hidden");
    menuProfile.classList.remove("hidden");
    menuLogout.classList.remove("hidden");
}

function disableVendorMenu() {
    menuLogin.classList.remove("hidden");
    menuDashboard.classList.add("hidden");
    menuAddItem.classList.add("hidden");
    menuProfile.classList.add("hidden");
    menuLogout.classList.add("hidden");
}

/* PAGE OPENERS */
function openDashboard() {
    if (!vendor) return openLogin();
    showPage("dashboard");
    loadProfile();
    loadMyPosts();
}

function openAddItem() {
    if (!vendor) return openLogin();
    showPage("addItem");
}

function openProfile() {
    if (!vendor) return openLogin();
    showPage("profile");
    loadProfileSettings();
}

/* FEED LOADING */
function loadFeed() {
    Promise.all([
        fetch("/api/feed").then(r => r.json()),
        fetch("/api/profiles").then(r => r.json())
    ]).then(([feed, profiles]) => {
        fullFeed = feed;
        profilesMap = profiles || {};
        populateVendorFilter(feed);
        renderFeed();
    });
}

function populateVendorFilter(feed) {
    const vendors = [...new Set(feed.map(p => p.vendor))];
    vendorFilter.innerHTML = `<option value="">All Vendors</option>`;
    vendors.forEach(v => {
        const opt = document.createElement("option");
        opt.value = v;
        opt.textContent = v;
        vendorFilter.appendChild(opt);
    });
    if (currentFilterVendor) vendorFilter.value = currentFilterVendor;
}

function applyFilters() {
    currentFilterVendor = vendorFilter.value;
    currentSearch = searchInput.value.trim().toLowerCase();
    currentSort = sortSelect.value;
    renderFeed();
}

function clearFilter() {
    currentFilterVendor = "";
    vendorFilter.value = "";
    applyFilters();
}

function clearSearch() {
    currentSearch = "";
    searchInput.value = "";
    applyFilters();
}

/* FEED RENDERING */
function renderFeed() {
    const feedEl = document.getElementById("feed");
    feedEl.innerHTML = "";

    let list = [...fullFeed];

    if (currentFilterVendor) {
        list = list.filter(p => p.vendor === currentFilterVendor);
    }

    if (currentSearch) {
        list = list.filter(p => (p.title || "").toLowerCase().includes(currentSearch));
    }

    switch (currentSort) {
        case "oldest":
            list.sort((a, b) => a.created - b.created);
            break;
        case "priceLow":
            list.sort((a, b) => (parseFloat(a.price) || 0) - (parseFloat(b.price) || 0));
            break;
        case "priceHigh":
            list.sort((a, b) => (parseFloat(b.price) || 0) - (parseFloat(a.price) || 0));
            break;
        case "vendor":
            list.sort((a, b) => (a.vendor || "").localeCompare(b.vendor || ""));
            break;
        default:
            list.sort((a, b) => b.created - a.created);
    }

    const activeFilters = [];
    if (currentFilterVendor) activeFilters.push("Vendor: " + currentFilterVendor);
    if (currentSearch) activeFilters.push("Search: " + currentSearch);
    if (currentSort && currentSort !== "newest") activeFilters.push("Sort: " + currentSort);
    activeFiltersEl.textContent = activeFilters.join(" • ");

    list.forEach(p => {
        const card = document.createElement("div");
        card.className = "card";
        card.onclick = () => openViewer(p);

        const img = document.createElement("img");
        img.className = "main-img";
        img.src = "uploads/" + p.image;

        const avatarSrc = profilesMap[p.vendor] && profilesMap[p.vendor].avatar
            ? "uploads/" + profilesMap[p.vendor].avatar
            : "";
        if (avatarSrc) {
            const av = document.createElement("img");
            av.className = "card-avatar";
            av.src = avatarSrc;
            card.appendChild(av);
        }

        const body = document.createElement("div");
        body.className = "card-body";

        const title = document.createElement("div");
        title.className = "card-title";
        title.textContent = p.title || "(No title)";

        const meta = document.createElement("div");
        meta.className = "card-meta";
        meta.innerHTML = `
            <span>$${p.price || "0"}</span>
            <span>${p.vendor}</span>
        `;

        body.appendChild(title);
        body.appendChild(meta);

        card.appendChild(img);
        card.appendChild(body);

        if (p.sold) {
            const soldOverlay = document.createElement("div");
            soldOverlay.className = "card-sold-overlay";
            soldOverlay.textContent = "SOLD";
            card.appendChild(soldOverlay);
        }

        feedEl.appendChild(card);
    });
}

/* VIEWER */
function openViewer(post) {
    viewerImg.src = "uploads/" + post.image;
    viewerMeta.textContent = `${post.title || ""} • $${post.price || "0"} • ${post.vendor}`;
    viewer.classList.remove("hidden");

    if (!vendor || vendor.name !== post.vendor) {
        fetch("/api/view", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ id: post.id })
        });
    }
}

viewerBack.onclick = closeViewer;
viewerOverlay.onclick = closeViewer;

let viewerStartY = null;
viewer.addEventListener("touchstart", e => {
    viewerStartY = e.touches[0].clientY;
});
viewer.addEventListener("touchmove", e => {
    if (viewerStartY === null) return;
    const dy = e.touches[0].clientY - viewerStartY;
    if (dy > 60) closeViewer();
});
viewer.addEventListener("touchend", () => {
    viewerStartY = null;
});

function closeViewer() {
    viewer.classList.add("hidden");
}

/* PROFILE */
function loadProfile() {
    fetch(`/api/profile/${vendor.name}`)
        .then(r => r.json())
        .then(p => {
            vendorAvatar.src = p.avatar ? "uploads/" + p.avatar : "uploads/default.png";
        });
}

function loadProfileSettings() {
    fetch(`/api/profile/${vendor.name}`)
        .then(r => r.json())
        .then(p => {
            profileAvatarPreview.src = p.avatar ? "uploads/" + p.avatar : "uploads/default.png";

            profileQuickPrices.innerHTML = "";
            const prices = p.quickPrices || [5, 10, 20];
            prices.forEach(val => {
                const input = document.createElement("input");
                input.type = "number";
                input.value = val;
                profileQuickPrices.appendChild(input);
            });
        });
}

function uploadAvatar() {
    const file = avatarUpload.files[0];
    if (!file) return;
    const fd = new FormData();
    fd.append("avatar", file);
    fd.append("vendor", vendor.name);

    fetch("/api/profile", { method: "POST", body: fd })
        .then(() => {
            loadProfile();
            loadFeed();
            loadMyPosts();
            openDashboard();
        });
}

function saveQuickPrices() {
    const inputs = profileQuickPrices.querySelectorAll("input");
    const values = Array.from(inputs)
        .map(i => parseFloat(i.value))
        .filter(v => !isNaN(v) && v > 0);

    const fd = new FormData();
    fd.append("vendor", vendor.name);
    fd.append("quickPrices", JSON.stringify(values));

    fetch("/api/profile", { method: "POST", body: fd })
        .then(() => alert("Quick prices saved"));
}

/* ADD ITEM */
function selectImage() {
    selectedFile = postImage.files[0];
    if (!selectedFile) return;
    selectedImage.src = URL.createObjectURL(selectedFile);

    imageButton.classList.add("hidden");
    selectedImage.classList.remove("hidden");
    postTitle.classList.remove("hidden");
    postPrice.parentElement.classList.remove("hidden");
    quickPrices.classList.remove("hidden");
    postBtn.classList.remove("hidden");

    loadQuickPricesForCreate();
}

function reselectImage() {
    postImage.click();
}

function loadQuickPricesForCreate() {
    fetch(`/api/profile/${vendor.name}`)
        .then(r => r.json())
        .then(p => {
            quickPrices.innerHTML = "";
            (p.quickPrices || [5, 10, 20]).forEach(price => {
                const btn = document.createElement("button");
                btn.textContent = "$" + price;
                btn.onclick = () => postPrice.value = price;
                quickPrices.appendChild(btn);
            });
        });
}

function createPost() {
    if (!selectedFile) return alert("Select an image first");
    const fd = new FormData();
    fd.append("image", selectedFile);
    fd.append("vendor", vendor.name);
    fd.append("title", postTitle.value);
    fd.append("price", postPrice.value);

    fetch("/api/create", { method: "POST", body: fd })
        .then(() => {
            triggerConfetti();
            postTitle.value = "";
            postPrice.value = "";
            selectedImage.classList.add("hidden");
            imageButton.classList.remove("hidden");
            loadFeed();
            loadMyPosts();
            openDashboard();
        });
}

function triggerConfetti() {
    postConfetti.classList.remove("hidden");
    setTimeout(() => postConfetti.classList.add("hidden"), 700);
}

/* MY POSTS */
function loadMyPosts() {
    fetch("/api/feed")
        .then(r => r.json())
        .then(feed => {
            const mine = feed.filter(p => p.vendor === vendor.name);
            myPosts.innerHTML = "";

            mine.forEach(p => {
                const row = document.createElement("div");

                const thumb = document.createElement("img");
                thumb.className = "post-thumb";
                thumb.src = "uploads/" + p.image;

                const avatarSrc = profilesMap[p.vendor] && profilesMap[p.vendor].avatar
                    ? "uploads/" + profilesMap[p.vendor].avatar
                    : "";
                const avatar = document.createElement("img");
                avatar.className = "post-avatar";
                if (avatarSrc) avatar.src = avatarSrc;

                const info = document.createElement("div");
                info.style.flex = "1";
                info.innerHTML = `
                    <div>${p.title || "(No title)"} - $${p.price || "0"}</div>
                    <div style="font-size:11px;color:#888;">
                        ${p.sold ? "SOLD" : ""}
                    </div>
                `;

                const btnSold = document.createElement("button");
                btnSold.className = "btn-sold";
                btnSold.textContent = "Sold";
                btnSold.onclick = () => markSold(p.id);

                const btnDelete = document.createElement("button");
                btnDelete.className = "btn-delete";
                btnDelete.textContent = "Delete";
                btnDelete.onclick = () => deletePost(p.id);

                row.appendChild(thumb);
                row.appendChild(avatar);
                row.appendChild(info);
                row.appendChild(btnSold);
                row.appendChild(btnDelete);

                myPosts.appendChild(row);
            });

            statPosts.textContent = mine.length;
            statSold.textContent = mine.filter(p => p.sold).length;
        });
}

function markSold(id) {
    fetch("/api/sold", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id })
    }).then(() => {
        loadFeed();
        loadMyPosts();
    });
}

function deletePost(id) {
    fetch("/api/delete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id })
    }).then(() => {
        loadFeed();
        loadMyPosts();
    });
}

/* AUTO LOGIN + AUTO REFRESH */
window.onload = () => {
    const saved = localStorage.getItem("vendor");
    if (saved) {
        vendor = JSON.parse(saved);
        enableVendorMenu();
        openDashboard();
    } else {
        disableVendorMenu();
        showPage("feed");
    }

    loadFeed();
    setInterval(loadFeed, 10000);
};
