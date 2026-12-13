
const loginTab = document.getElementById("loginTab");
const registerTab = document.getElementById("registerTab");

const loginForm = document.getElementById("loginForm");
const registerForm = document.getElementById("registerForm");
const logoutButton = document.getElementById("logoutButton");

loginTab.addEventListener("click", function() {
    loginForm.hidden = false;
    registerForm.hidden = true;

    loginTab.classList.add("active");
    registerTab.classList.remove("active");
});

registerTab.addEventListener("click", function() {
    registerForm.hidden = false;
    loginForm.hidden = true;

    registerTab.classList.add("active");
    loginTab.classList.remove("active");
});
registerForm.addEventListener("submit", async function(event) {
    event.preventDefault();

    const name = document.getElementById("registerName").value.trim();
    const email = document.getElementById("registerEmail").value.trim();
    const password = document.getElementById("registerPassword").value;
    const role = document.getElementById("userRole").value;

    const authMessage = document.getElementById("authMessage");

    try {
        const response = await fetch("/api/register", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                name: name,
                email: email,
                password: password,
                role: role
            })
        });

        const result = await response.json();

        authMessage.textContent = result.message;

        if (response.ok) {
            registerForm.reset();
        }

    } catch (error) {
        console.error("Registration error:", error);
        authMessage.textContent = "Could not connect to the server.";
    }
});
// Login existing user
loginForm.addEventListener("submit", async function(event) {
    event.preventDefault();

    const email = document.getElementById("loginEmail").value.trim();
    const password = document.getElementById("loginPassword").value;

    const authMessage = document.getElementById("authMessage");

    try {
        const response = await fetch("/api/login", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            credentials: "same-origin",
            body: JSON.stringify({
                email: email,
                password: password
            })
        });

        const result = await response.json();

        authMessage.textContent = result.message;
if (response.ok) {
    loginForm.reset();

    if (result.user.role === "customer") {
        window.location.href = "/pages/customer-dashboard.html";
    } 
    else if (result.user.role === "business") {
        window.location.href = "/pages/business-dashboard.html";
    }
}
    } catch (error) {
        console.error("Login error:", error);
        authMessage.textContent = "Could not connect to the server.";
    }
});
// Logout user
logoutButton.addEventListener("click", async function() {
    try {
        const response = await fetch("/api/logout", {
            method: "POST",
            credentials: "same-origin"
        });

        const result = await response.json();

        if (response.ok) {
            logoutButton.hidden = true;
            loginForm.hidden = false;
            registerForm.hidden = true;

            loginTab.classList.add("active");
            registerTab.classList.remove("active");

            document.getElementById("authMessage").textContent =
                result.message;
        }

    } catch (error) {
        console.error("Logout error:", error);
        document.getElementById("authMessage").textContent =
            "Could not log out.";
    }
});