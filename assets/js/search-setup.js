let searchTheme = determineComputedTheme();
const ninjaKeys = document.querySelector("ninja-keys");

if (searchTheme === "dark") {
  ninjaKeys.classList.add("dark");
} else {
  ninjaKeys.classList.remove("dark");
}

const openSearchModal = () => {
  // collapse navbarNav if expanded on mobile
  const menu = document.getElementById("navbarNav");
  if (menu.classList.contains("show")) document.querySelector(".navbar-toggler").click();
  ninjaKeys.open();
};
