// ==================================
// MY INSTAGRAM 2.0
// Complete JavaScript
// ==================================

const USERS_KEY = "myInstaUsers";
const POSTS_KEY = "myInstaPosts";
const CURRENT_KEY = "myInstaCurrentUser";

// GET SAVED DATA

function getData(key, fallback) {
  try {
    const data = JSON.parse(localStorage.getItem(key));
    return data === null ? fallback : data;
  } catch (error) {
    return fallback;
  }
}

let users = getData(USERS_KEY, []);
let posts = getData(POSTS_KEY, []);
let currentUser = getData(CURRENT_KEY, null);
let selectedImage = "";

// SAVE DATA

function saveUsers() {
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
}

function savePosts() {
  localStorage.setItem(POSTS_KEY, JSON.stringify(posts));
}

function saveCurrentUser() {
  localStorage.setItem(CURRENT_KEY, JSON.stringify(currentUser));
}

// ELEMENTS

const authScreen = document.getElementById("authScreen");
const mainApp = document.getElementById("mainApp");

const loginForm = document.getElementById("loginForm");
const signupForm = document.getElementById("signupForm");

const authMessage = document.getElementById("authMessage");
const postMessage = document.getElementById("postMessage");

const feed = document.getElementById("feed");
const myPosts = document.getElementById("myPosts");

// SAFE TEXT

function addText(parent, tag, className, value) {
  const element = document.createElement(tag);
  element.className = className;
  element.textContent = value;
  parent.appendChild(element);
  return element;
}

// SHOW LOGIN

function showLogin() {
  loginForm.classList.remove("hidden");
  signupForm.classList.add("hidden");
  authMessage.textContent = "";
}

// SHOW SIGNUP

function showSignup() {
  signupForm.classList.remove("hidden");
  loginForm.classList.add("hidden");
  authMessage.textContent = "";
}

// SIGNUP

document.getElementById("showSignup").addEventListener("click", function(e) {
  e.preventDefault();
  showSignup();
});

document.getElementById("showLogin").addEventListener("click", function(e) {
  e.preventDefault();
  showLogin();
});

document.getElementById("signupBtn").addEventListener("click", function() {

  const name = document.getElementById("signupName").value.trim();
  const username = document.getElementById("signupUsername").value.trim().toLowerCase();
  const password = document.getElementById("signupPassword").value;

  if (!name || !username || !password) {
    authMessage.textContent = "Please fill all fields.";
    return;
  }

  if (!/^[a-z0-9_.]{3,20}$/.test(username)) {
    authMessage.textContent = "Username must be 3-20 characters. Use letters, numbers, _ or .";
    return;
  }

  if (password.length < 6) {
    authMessage.textContent = "Password must be at least 6 characters.";
    return;
  }

  const exists = users.some(user => user.username === username);

  if (exists) {
    authMessage.textContent = "Username already exists.";
    return;
  }

  const newUser = {
    id: Date.now().toString(),
    name: name,
    username: username,
    password: password
  };

  users.push(newUser);
  saveUsers();

  currentUser = {
    id: newUser.id,
    name: newUser.name,
    username: newUser.username
  };

  saveCurrentUser();

  document.getElementById("signupName").value = "";
  document.getElementById("signupUsername").value = "";
  document.getElementById("signupPassword").value = "";

  openApp();
});

// LOGIN

document.getElementById("loginBtn").addEventListener("click", function() {

  const username = document.getElementById("loginUsername").value.trim().toLowerCase();
  const password = document.getElementById("loginPassword").value;

  if (!username || !password) {
    authMessage.textContent = "Enter username and password.";
    return;
  }

  const user = users.find(
    u => u.username === username && u.password === password
  );

  if (!user) {
    authMessage.textContent = "Incorrect username or password.";
    return;
  }

  currentUser = {
    id: user.id,
    name: user.name,
    username: user.username
  };

  saveCurrentUser();

  document.getElementById("loginUsername").value = "";
  document.getElementById("loginPassword").value = "";

  openApp();
});

// OPEN APPLICATION

function openApp() {

  authScreen.classList.add("hidden");
  mainApp.classList.remove("hidden");

  showPage("home");
  renderFeed();
  renderProfile();
}

// LOGOUT

document.getElementById("logoutBtn").addEventListener("click", function() {

  currentUser = null;
  localStorage.removeItem(CURRENT_KEY);

  mainApp.classList.add("hidden");
  authScreen.classList.remove("hidden");

  showLogin();
});

// NAVIGATION

document.querySelectorAll(".navigation button").forEach(button => {

  button.addEventListener("click", function() {
    showPage(button.dataset.page);
  });

});

function showPage(page) {

  document.querySelectorAll(".page").forEach(section => {
    section.classList.add("hidden");
  });

  document.getElementById(page + "Page").classList.remove("hidden");

  if (page === "home") renderFeed();
  if (page === "profile") renderProfile();
}

// IMAGE PREVIEW

document.getElementById("postImage").addEventListener("change", function(e) {

  const file = e.target.files[0];

  selectedImage = "";

  if (!file) {
    document.getElementById("imagePreview").classList.add("hidden");
    return;
  }

  if (!file.type.startsWith("image/")) {
    postMessage.textContent = "Please select an image.";
    e.target.value = "";
    return;
  }

  if (file.size > 10 * 1024 * 1024) {
    postMessage.textContent = "Image must be smaller than 10 MB.";
    e.target.value = "";
    return;
  }

  const preview = document.getElementById("imagePreview");

  selectedImage = URL.createObjectURL(file);
  preview.src = selectedImage;
  preview.classList.remove("hidden");

  postMessage.textContent = "";
});

// COMPRESS IMAGE

function compressImage(file) {

  return new Promise((resolve, reject) => {

    const reader = new FileReader();

    reader.onload = function(event) {

      const image = new Image();

      image.onload = function() {

        const canvas = document.createElement("canvas");

        const maxWidth = 1000;
        const scale = Math.min(1, maxWidth / image.width);

        canvas.width = Math.round(image.width * scale);
        canvas.height = Math.round(image.height * scale);

        const context = canvas.getContext("2d");

        context.drawImage(
          image,
          0,
          0,
          canvas.width,
          canvas.height
        );

        resolve(canvas.toDataURL("image/jpeg", 0.75));
      };

      image.onerror = reject;
      image.src = event.target.result;
    };

    reader.onerror = reject;
    reader.readAsDataURL(file);

  });
}

// CREATE POST

document.getElementById("publishBtn").addEventListener("click", async function() {

  const caption = document.getElementById("postCaption").value.trim();
  const file = document.getElementById("postImage").files[0];

  if (!file) {
    postMessage.textContent = "Please select a photo first.";
    return;
  }

  if (!currentUser) return;

  const button = this;

  button.disabled = true;
  button.textContent = "Uploading...";

  try {

    const imageData = await compressImage(file);

    const newPost = {
      id: Date.now().toString() + Math.random().toString(16).slice(2),
      userId: currentUser.id,
      username: currentUser.username,
      name: currentUser.name,
      image: imageData,
      caption: caption,
      likes: [],
      comments: [],
      date: new Date().toISOString()
    };

    posts.unshift(newPost);
    savePosts();

    document.getElementById("postCaption").value = "";
    document.getElementById("postImage").value = "";

    const preview = document.getElementById("imagePreview");
    preview.src = "";
    preview.classList.add("hidden");

    selectedImage = "";

    postMessage.style.color = "green";
    postMessage.textContent = "Post shared successfully!";

    renderFeed();
    renderProfile();
    showPage("home");

  } catch (error) {

    postMessage.style.color = "red";
    postMessage.textContent = "Image upload failed. Please try again.";

  } finally {

    button.disabled = false;
    button.textContent = "Share Post";

  }
});

// RENDER FEED

function renderFeed() {

  feed.innerHTML = "";

  if (posts.length === 0) {
    addText(feed, "p", "empty-message", "No posts yet. Create your first post!");
    return;
  }

  posts.forEach(post => {

    const card = document.createElement("article");
    card.className = "post";

    // HEADER

    const header = document.createElement("div");
    header.className = "post-header";

    const avatar = document.createElement("div");
    avatar.className = "post-avatar";
    avatar.textContent = (post.name || post.username || "?").charAt(0).toUpperCase();

    const name = document.createElement("strong");
    name.textContent = post.username || "user";

    header.append(avatar, name);
    card.appendChild(header);

    // IMAGE

    const image = document.createElement("img");
    image.className = "post-image";
    image.src = post.image;
    image.alt = "Post by " + (post.username || "user");

    card.appendChild(image);

    // ACTIONS

    const actions = document.createElement("div");
    actions.className = "post-actions";

    const liked = Array.isArray(post.likes) &&
      post.likes.includes(currentUser ? currentUser.id : "");

    const likeButton = document.createElement("button");
    likeButton.className = "action-btn like-btn" + (liked ? " liked" : "");
    likeButton.textContent = liked ? "♥" : "♡";
    likeButton.setAttribute("aria-label", "Like post");

    const commentButton = document.createElement("button");
    commentButton.className = "action-btn";
    commentButton.textContent = "💬";
    commentButton.setAttribute("aria-label", "Comment");

    actions.append(likeButton, commentButton);
    card.appendChild(actions);

    // DETAILS

    const details = document.createElement("div");
    details.className = "post-details";

    const likes = document.createElement("p");
    likes.className = "likes";
    likes.textContent = (post.likes || []).length + " likes";

    details.appendChild(likes);

    if (post.caption) {

      const caption = document.createElement("p");
      caption.className = "caption";

      const captionName = document.createElement("strong");
      captionName.textContent = (post.username || "user") + " ";

      caption.append(captionName, document.createTextNode(post.caption));
      details.appendChild(caption);
    }

    // COMMENTS

    const commentList = document.createElement("div");
    commentList.className = "comment-list";

    (post.comments || []).forEach(comment => {

      const item = document.createElement("p");
      item.className = "comment-item";

      const commentUser = document.createElement("strong");
      commentUser.textContent = comment.username + " ";

      item.append(commentUser, document.createTextNode(comment.text));

      commentList.appendChild(item);
    });

    details.appendChild(commentList);

    // COMMENT FORM

    const commentForm = document.createElement("form");
    commentForm.className = "comment-form";

    const commentInput = document.createElement("input");
    commentInput.type = "text";
    commentInput.placeholder = "Add a comment...";
    commentInput.maxLength = 300;

    const sendButton = document.createElement("button");
    sendButton.type = "submit";
    sendButton.textContent = "Post";

    commentForm.append(commentInput, sendButton);
    details.appendChild(commentForm);

    card.appendChild(details);

    // LIKE FUNCTION

    likeButton.addEventListener("click", function() {

      if (!currentUser) return;

      if (!Array.isArray(post.likes)) post.likes = [];

      const index = post.likes.indexOf(currentUser.id);

      if (index === -1) {
        post.likes.push(currentUser.id);
      } else {
        post.likes.splice(index, 1);
      }

      savePosts();
      renderFeed();
    });

    // COMMENT BUTTON

    commentButton.addEventListener("click", function() {
      commentInput.focus();
    });

    // COMMENT SUBMIT

    commentForm.addEventListener("submit", function(e) {

      e.preventDefault();

      const text = commentInput.value.trim();

      if (!text || !currentUser) return;

      if (!Array.isArray(post.comments)) post.comments = [];

      post.comments.push({
        username: currentUser.username,
        text: text
      });

      savePosts();
      renderFeed();
    });

    feed.appendChild(card);

  });
}

// PROFILE

function renderProfile() {

  if (!currentUser) return;

  document.getElementById("profileName").textContent = currentUser.name;
  document.getElementById("profileUsername").textContent =
    "@" + currentUser.username;

  const ownPosts = posts.filter(post => post.userId === currentUser.id);

  document.getElementById("postCount").textContent = ownPosts.length;

  myPosts.innerHTML = "";

  if (ownPosts.length === 0) {
    addText(myPosts, "p", "empty-message", "You haven't shared any posts yet.");
    return;
  }

  ownPosts.forEach(post => {

    const image = document.createElement("img");

    image.src = post.image;
    image.alt = "My post";

    myPosts.appendChild(image);

  });
}

// AUTO LOGIN

if (
  currentUser &&
  currentUser.id &&
  users.some(user => user.id === currentUser.id)
) {

  openApp();

} else {

  currentUser = null;
  localStorage.removeItem(CURRENT_KEY);
  showLogin();

}
