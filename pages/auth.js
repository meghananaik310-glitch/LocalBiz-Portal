fetch("/api/me", {
    credentials: "same-origin"
})
.then(function(response) {
    if (!response.ok) {
        window.location.href = "login.html";
        return null;
    }

    return response.json();
})
.then(function(result) {
    if (result && result.loggedIn) {
        console.log("User authenticated:", result.user.name);
    }
})
.catch(function(error) {
    console.error("Authentication check failed:", error);
    window.location.href = "login.html";
});