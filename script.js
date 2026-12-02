import { initializeApp } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js";

import {
  getAuth,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  updateProfile
} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js";

import {
  getFirestore,
  doc,
  getDoc,
  setDoc,
  collection,
  addDoc,
  getDocs,
  query,
  orderBy,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";

// FIREBASE CONFIG
const firebaseConfig = {
  apiKey: "AIzaSyAwULFUW3jbUMVsxIOhDh-CjTW84bGzC-s",
  authDomain: "instagram-pro-23f96.firebaseapp.com",
  projectId: "instagram-pro-23f96",
  storageBucket: "instagram-pro-23f96.firebasestorage.app",
  messagingSenderId: "308640573942",
  appId: "1:308640573942:web:1646fe9fbe60910c48ffd7",
  measurementId: "G-2DZD7T5CT4"
};

// INITIALIZE FIREBASE
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

const $ = (id) => document.getElementById(id);

let currentUser = null;

// SIGN UP
$("signupBtn").addEventListener("click", async () => {
  const name = $("signupName").value.trim();
  const username = $("signupUsername").value.trim();
  const email = $("signupEmail").value.trim();
  const password = $("signupPassword").value;

  if (!name || !username || !email || !password) {
    $("authMessage").textContent = "सभी जानकारी भरो।";
    return;
  }

  if (password.length < 6) {
    $("authMessage").textContent =
      "पासवर्ड कम से कम 6 अक्षर का होना चाहिए।";
    return;
  }

  try {
    $("signupBtn").disabled = true;
    $("authMessage").textContent = "Account बनाया जा रहा है...";

    const result = await createUserWithEmailAndPassword(
      auth,
      email,
      password
    );

    await updateProfile(result.user, {
      displayName: name
    });

    await setDoc(doc(db, "users", result.user.uid), {
      uid: result.user.uid,
      name: name,
      username: username,
      email: email,
      createdAt: serverTimestamp()
    });

    $("authMessage").textContent = "Account बन गया!";
  } catch (error) {
    $("authMessage").textContent = getErrorMessage(error);
  } finally {
    $("signupBtn").disabled = false;
  }
});

// LOGIN
$("loginBtn").addEventListener("click", async () => {
  const email = $("loginEmail").value.trim();
  const password = $("loginPassword").value;

  if (!email || !password) {
    $("authMessage").textContent = "Email और Password भरो।";
    return;
  }

  try {
    $("loginBtn").disabled = true;
    $("authMessage").textContent = "Login हो रहा है...";

    await signInWithEmailAndPassword(auth, email, password);

    $("authMessage").textContent = "Login सफल!";
  } catch (error) {
    $("authMessage").textContent = getErrorMessage(error);
  } finally {
    $("loginBtn").disabled = false;
  }
});

// LOGOUT
$("logoutBtn").addEventListener("click", async () => {
  try {
    await signOut(auth);
  } catch (error) {
    alert(getErrorMessage(error));
  }
});

// LOGIN STATUS
onAuthStateChanged(auth, async (user) => {
  currentUser = user;

  if (user) {
    $("authSection").hidden = true;
    $("appSection").hidden = false;
    $("logoutBtn").hidden = false;

    await showProfile();
    await loadPosts();
    showPage("homePage");
  } else {
    $("authSection").hidden = false;
    $("appSection").hidden = true;
    $("logoutBtn").hidden = true;
  }
});

// PAGE NAVIGATION
function showPage(pageId) {
  document.querySelectorAll(".page").forEach((page) => {
    page.hidden = page.id !== pageId;
  });
}

$("homeTab").addEventListener("click", async () => {
  showPage("homePage");
  await loadPosts();
});

$("createTab").addEventListener("click", () => {
  showPage("createPage");
});

$("profileTab").addEventListener("click", async () => {
  showPage("profilePage");
  await showProfile();
  await loadPosts();
});

// LOAD MY PROFILE
async function showProfile() {
  if (!currentUser) return;

  try {
    const profileRef = doc(db, "users", currentUser.uid);
    const profileSnapshot = await getDoc(profileRef);

    if (profileSnapshot.exists()) {
      const data = profileSnapshot.data();

      $("profileInfo").textContent =
        "Name: " + (data.name || "User") +
        " | Username: @" + (data.username || "user") +
        " | Email: " + (data.email || currentUser.email);
    } else {
      $("profileInfo").textContent = "Profile नहीं मिली।";
    }
  } catch (error) {
    $("profileInfo").textContent = getErrorMessage(error);
  }
}

// CREATE TEXT POST
$("publishBtn").addEventListener("click", async () => {
  if (!currentUser) return;

  const caption = $("postCaption").value.trim();

  if (!caption) {
    $("postMessage").textContent = "पहले कुछ लिखो।";
    return;
  }

  try {
    $("publishBtn").disabled = true;
    $("postMessage").textContent = "Post हो रही है...";

    await addDoc(collection(db, "posts"), {
      uid: currentUser.uid,
      name: currentUser.displayName || "User",
      caption: caption,
      createdAt: serverTimestamp()
    });

    $("postCaption").value = "";
    $("postMessage").textContent = "Post सफलतापूर्वक शेयर हो गई!";

    await loadPosts();
  } catch (error) {
    $("postMessage").textContent = getErrorMessage(error);
  } finally {
    $("publishBtn").disabled = false;
  }
});

// LOAD POSTS
async function loadPosts() {
  if (!currentUser) return;

  const feed = $("feed");
  const myPosts = $("myPosts");

  feed.replaceChildren();
  myPosts.replaceChildren();

  try {
    const postsQuery = query(
      collection(db, "posts"),
      orderBy("createdAt", "desc")
    );

    const snapshot = await getDocs(postsQuery);

    if (snapshot.empty) {
      feed.textContent = "अभी कोई पोस्ट नहीं है।";
      myPosts.textContent = "आपकी कोई पोस्ट नहीं है।";
      return;
    }

    let myPostCount = 0;

    snapshot.forEach((postDoc) => {
      const post = postDoc.data();

      const card = document.createElement("article");
      card.className = "post-card";

      const heading = document.createElement("h3");
      heading.textContent = post.name || "User";

      const caption = document.createElement("p");
      caption.textContent = post.caption || "";

      card.append(heading, caption);
      feed.appendChild(card);

      if (post.uid === currentUser.uid) {
        myPosts.appendChild(card.cloneNode(true));
        myPostCount++;
      }
    });

    if (myPostCount === 0) {
      myPosts.textContent = "आपकी कोई पोस्ट नहीं है।";
    }
  } catch (error) {
    feed.textContent = getErrorMessage(error);
  }
}

// ERROR MESSAGES
function getErrorMessage(error) {
  const messages = {
    "auth/email-already-in-use": "यह Email पहले से इस्तेमाल हो रही है।",
    "auth/invalid-email": "Email सही नहीं है।",
    "auth/weak-password": "पासवर्ड कम से कम 6 अक्षर का होना चाहिए।",
    "auth/invalid-credential": "Email या Password गलत है।",
    "auth/network-request-failed": "Internet कनेक्शन चेक करो।",
    "permission-denied": "Firestore Security Rules अनुमति नहीं दे रहे।"
  };

  return messages[error.code] || error.message || "कुछ गलती हुई है।";
}
