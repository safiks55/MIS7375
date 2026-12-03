/*
  Program name: remember.js
  Author: Safik
  Date created: 11/30/2026
  Date last edited: 11/30/2026
  Version: 1.1
  Description: Cookie, Local Storage and time-based functionality
               for AuraMed Health System
  Note: HW4 updates include:
        - Remember first name using a cookie with a 48-hour expiration.
        - Display welcome messages for new and returning users.
        - Save and restore non-secure form information using Local Storage.
        - Clear saved information when Remember Me is unchecked.
        - Hide returning user options after identity confirmation.
        - Display live date and time using setInterval().
        References:
        - https://www.w3schools.com/js/js_cookies.asp
        - https://www.w3schools.com/jsref/prop_win_localstorage.asp
*/

document.addEventListener("DOMContentLoaded", function () {
  const formEl = document.getElementById("patientForm");
  const firstNameInput = document.getElementById("firstName");
  const rememberMe = document.getElementById("rememberMe");
  const welcomeMessage = document.getElementById("welcomeMessage");
  const returningUser = document.getElementById("returningUser");
  const newUser = document.getElementById("newUser");
  const newUserText = document.getElementById("newUserText");
  const confirmUserBtn = document.getElementById("confirmUserBtn");
  const stateInput = document.getElementById("state");

  const cookieName = "auramedHW4FirstName";
  const storageKey = "auramedHW4Form";

  let waitingForConfirmation = false;
  let pendingState = "";

  // ==========================================
  // 1. COOKIE FUNCTIONS
  // ==========================================

  // Save first name for 48 hours
  function setNameCookie(firstName) {
    document.cookie =
      cookieName +
      "=" +
      encodeURIComponent(firstName) +
      "; max-age=172800; SameSite=Lax";
  }

  // Retrieve first name from existing cookie
  function getNameCookie() {
    const cookies = document.cookie.split(";");

    for (let i = 0; i < cookies.length; i++) {
      const cookie = cookies[i].trim();

      if (cookie.startsWith(cookieName + "=")) {
        return decodeURIComponent(cookie.substring(cookieName.length + 1));
      }
    }

    return "";
  }

  // Expire the existing first name cookie
  function deleteNameCookie() {
    document.cookie = cookieName + "=; max-age=0; SameSite=Lax";
  }

  // ==========================================
  // 2. LOCAL STORAGE FUNCTIONS
  // ==========================================

  // Only save non-secret fields for this demonstration.
  // Do not save SSN, DOB, passwords or medical information.
  const savedFields = [
    "middleInitial",
    "lastName",
    "gender",
    "addressLine1",
    "addressLine2",
    "city",
    "state",
    "zipCode",
    "email",
    "username",
  ];

  function saveFormData() {
    if (!rememberMe.checked || waitingForConfirmation) {
      return;
    }

    const firstName = firstNameInput.value.trim();
    const nameRegex = /^[A-Za-z' -]{1,30}$/;

    // Save information only when a valid first name is entered
    if (!nameRegex.test(firstName)) {
      clearSavedData();
      return;
    }

    // Save first name in cookie
    setNameCookie(firstName);

    // Save remaining non-secure information in Local Storage
    const formData = {
      firstName: firstName,
    };

    savedFields.forEach(function (fieldName) {
      formData[fieldName] = formEl.elements[fieldName].value;
    });

    // Preserve saved state while Fetch API is still loading
    if (pendingState !== "") {
      formData.state = pendingState;
    }

    try {
      localStorage.setItem(storageKey, JSON.stringify(formData));
    } catch (error) {
      console.error("Error saving form information:", error);
    }
  }

  // Restore previously saved information
  function restoreFormData(firstName) {
    try {
      const savedData = JSON.parse(localStorage.getItem(storageKey));

      // Confirm that the saved data matches the cookie
      if (!savedData || savedData.firstName !== firstName) {
        localStorage.removeItem(storageKey);
        return;
      }

      savedFields.forEach(function (fieldName) {
        if (typeof savedData[fieldName] === "string") {
          if (fieldName === "state") {
            pendingState = savedData[fieldName];
            restoreState();
          } else {
            formEl.elements[fieldName].value = savedData[fieldName];
          }
        }
      });
    } catch (error) {
      console.error("Error restoring form information:", error);
    }
  }

  // Restore state selection after Fetch API loads the options
  function restoreState() {
    if (pendingState !== "" && stateInput.options.length > 1) {
      stateInput.value = pendingState;
      pendingState = "";
    }
  }

  // Watch for the state options to be loaded by script.js
  const stateObserver = new MutationObserver(restoreState);

  stateObserver.observe(stateInput, {
    childList: true,
  });

  // Delete cookie and saved form information
  function clearSavedData() {
    deleteNameCookie();
    pendingState = "";

    try {
      localStorage.removeItem(storageKey);
    } catch (error) {
      console.error("Error clearing form information:", error);
    }
  }

  // ==========================================
  // 3. NEW AND RETURNING USER SETUP
  // ==========================================

  function showNewUser() {
    welcomeMessage.innerText = "Welcome New User!";
    returningUser.classList.add("hidden");
    newUser.checked = false;
    waitingForConfirmation = false;
  }

  const savedName = getNameCookie();

  if (savedName !== "") {
    // Display returning user message and prefill first name
    welcomeMessage.innerText = "Welcome back, " + savedName + "!";
    firstNameInput.value = savedName;

    // Display dynamic new user checkbox
    newUserText.innerText =
      "Not " + savedName + "? Click here to start as a new user.";

    returningUser.classList.remove("hidden");
    confirmUserBtn.classList.remove("hidden");

    // Wait for confirmation before restoring Local Storage
    waitingForConfirmation = true;
  } else {
    // Remove any old Local Storage data if the cookie has expired
    clearSavedData();
    showNewUser();
  }

  // Restore saved information after user confirms identity
  confirmUserBtn.addEventListener("click", function () {
    const currentName = getNameCookie();

    if (currentName !== "") {
      firstNameInput.value = currentName;
      restoreFormData(currentName);
      waitingForConfirmation = false;

      // Hide returning user options after confirmation
      returningUser.classList.add("hidden");

      // Require validation again after restoring information
      document.getElementById("submitBtn").classList.add("hidden");
      document.getElementById("reviewArea").classList.add("hidden");
    } else {
      formEl.reset();
    }
  });

  // Clear the form if this is a different user
  newUser.addEventListener("change", function () {
    if (newUser.checked) {
      formEl.reset();
      firstNameInput.focus();
    }
  });

  // ==========================================
  // 4. REMEMBER ME CHECKBOX
  // ==========================================

  rememberMe.addEventListener("change", function () {
    if (rememberMe.checked) {
      saveFormData();
    } else {
      clearSavedData();
      showNewUser();
    }
  });

  // ==========================================
  // 5. AUTOMATIC SAVING OF FORM FIELDS
  // ==========================================

  // Save information when the user leaves a field
  formEl.addEventListener("focusout", function (e) {
    if (e.target.name === "firstName" || savedFields.includes(e.target.name)) {
      saveFormData();
    }
  });

  // Save information when dropdowns or radio buttons change
  formEl.addEventListener("change", function (e) {
    if (e.target.name === "firstName" || savedFields.includes(e.target.name)) {
      saveFormData();
    }
  });

  // ==========================================
  // 6. RESET FORM AND CLEAR SAVED INFORMATION
  // ==========================================

  formEl.addEventListener("reset", function () {
    clearSavedData();
    showNewUser();

    // Clear existing validation error messages
    document.querySelectorAll(".error-msg").forEach(function (el) {
      el.innerText = "";
    });

    // Hide review area and submit button
    document.getElementById("reviewArea").classList.add("hidden");
    document.getElementById("reviewContent").innerHTML = "";
    document.getElementById("submitBtn").classList.add("hidden");
  });

  // ==========================================
  // 7. DEMONSTRATION FORM SUBMISSION
  // ==========================================

  // Redirect without exposing patient information in the URL
  formEl.addEventListener("submit", function (e) {
    e.preventDefault();

    const submitBtn = document.getElementById("submitBtn");

    if (!submitBtn.classList.contains("hidden")) {
      window.location.href = "thankYou.html";
    }
  });

  // ==========================================
  // 8. TIME-BASED EVENT - LIVE DATE & TIME
  // ==========================================

  const currentDateEl = document.getElementById("current-date");

  // Display current date and time in the header
  function updateDateTime() {
    const now = new Date();

    const dateOptions = {
      weekday: "long",
      month: "short",
      day: "numeric",
      year: "numeric",
    };

    const timeOptions = {
      hour: "numeric",
      minute: "2-digit",
      second: "2-digit",
      hour12: true,
    };

    const currentDate = now.toLocaleDateString("en-US", dateOptions);
    const currentTime = now.toLocaleTimeString("en-US", timeOptions);

    currentDateEl.innerText = currentDate + " | " + currentTime;
  }

  // Display date and time immediately when the page opens
  updateDateTime();

  // Update the time every second
  setInterval(updateDateTime, 1000);
});
