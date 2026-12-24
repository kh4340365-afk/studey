const filterPanel = document.querySelector(".filters");
const filterGroups = [...filterPanel.querySelectorAll(".fgroup[data-filter-group]")];
const categoryBoxes = [...filterPanel.querySelectorAll('input[name="category"]')];
const allCategoriesBox = filterPanel.querySelector(
  'input[name="category"][value="all"]',
);
const cards = [...document.querySelectorAll(".card[data-category]")];
const clearButton = document.getElementById("clear-all");
const countLine = document.querySelector(".results__count");
const sidebarCount = document.getElementById("filter-total");
const emptyMessage = document.getElementById("grid-empty");
const emptyReset = document.getElementById("empty-reset");
const grid = document.getElementById("course-grid");
const chipsBox = document.getElementById("chips");
const pager = document.querySelector(".pager");
const submitButton = document.querySelector(".filters__submit");

const GROUPS = ["category", "level", "duration", "rating", "price", "language", "format"];
const OPTION_LABELS = {
  category: {
    development: "Development",
    design: "Design",
    data: "Data",
    marketing: "Marketing",
    business: "Business",
    photography: "Photography",
    music: "Music",
  },
  duration: {
    short: "0–4 hours",
    medium: "4–12 hours",
    long: "12 hours +",
  },
};

function readSelections() {
  const selections = {};

  GROUPS.forEach((groupName) => {
    const checked = [
      ...filterPanel.querySelectorAll(
        'input[name="' + groupName + '"]:checked',
      ),
    ];

    selections[groupName] =
      groupName === "category"
        ? checked.filter((input) => input.value !== "all").map((input) => input.value)
        : groupName === "rating"
          ? checked.length
            ? Number(checked[0].value)
            : null
          : checked.map((input) => input.value);
  });

  return selections;
}

function matchesDuration(hours, bucket) {
  if (bucket === "short") return hours <= 4;
  if (bucket === "medium") return hours > 4 && hours <= 12;
  return hours > 12;
}

function matchesOption(card, groupName, value) {
  if (groupName === "category") return card.dataset.category === value;
  if (groupName === "level") {
    return (
      card.dataset.level === "all" ||
      card.dataset.level.split(",").includes(value)
    );
  }
  if (groupName === "duration") {
    return matchesDuration(Number(card.dataset.hours), value);
  }
  if (groupName === "rating") {
    return Number(card.dataset.rating) >= Number(value);
  }
  return card.dataset[groupName] === value;
}

function cardMatches(card, selections, skippedGroup) {
  return GROUPS.every((groupName) => {
    if (groupName === skippedGroup) return true;

    const selected = selections[groupName];
    if (groupName === "rating") {
      return selected === null || matchesOption(card, groupName, selected);
    }

    return (
      selected.length === 0 ||
      selected.some((value) => matchesOption(card, groupName, value))
    );
  });
}

function hasActiveFilters(selections) {
  return GROUPS.some((groupName) => {
    const selected = selections[groupName];
    return groupName === "rating" ? selected !== null : selected.length > 0;
  });
}

function matchingCards(selections) {
  return cards.filter((card) => cardMatches(card, selections));
}

function updateFacetCounts(selections) {
  filterGroups.forEach((group) => {
    const groupName = group.dataset.filterGroup;

    group.querySelectorAll("input").forEach((input) => {
      const count = input.closest(".frow").querySelector("[data-facet-count]");
      if (!count) return;

      const total =
        groupName === "category" && input.value === "all"
          ? cards.filter((card) => cardMatches(card, selections, groupName)).length
          : cards.filter(
              (card) =>
                cardMatches(card, selections, groupName) &&
                matchesOption(card, groupName, input.value),
            ).length;

      count.textContent = total.toLocaleString("en-US");
    });
  });
}

function updatePreview() {
  const selections = readSelections();
  sidebarCount.textContent = matchingCards(selections).length.toLocaleString(
    "en-US",
  );
  updateFacetCounts(selections);
}

function updateResultsCount(visible, isFiltered) {
  const total = visible.toLocaleString("en-US");

  if (visible === 0) {
    countLine.innerHTML =
      "Showing <strong>0</strong> of <strong>0</strong> matching courses";
  } else {
    countLine.innerHTML =
      "Showing <strong>1&ndash;" +
      total +
      "</strong> of <strong>" +
      total +
      "</strong> " +
      (isFiltered ? "matching courses" : "courses");
  }
}

function renderChips(selections) {
  chipsBox.replaceChildren();

  GROUPS.forEach((groupName) => {
    const selected =
      groupName === "rating"
        ? selections.rating === null
          ? []
          : [String(selections.rating)]
        : selections[groupName];

    selected.forEach((value) => {
      const input = filterPanel.querySelector(
        'input[name="' + groupName + '"][value="' + value + '"]',
      );
      if (!input) return;

      const label =
        (OPTION_LABELS[groupName] && OPTION_LABELS[groupName][value]) ||
        input.closest(".frow").querySelector(".frow__name").textContent.trim();
      const chip = document.createElement("button");
      const closeMark = document.createElement("span");

      chip.type = "button";
      chip.className = "chip";
      chip.setAttribute("aria-label", "Remove " + label + " filter");
      chip.append(document.createTextNode(label));

      closeMark.className = "chip__x";
      closeMark.setAttribute("aria-hidden", "true");
      closeMark.textContent = "×";
      chip.append(closeMark);

      chip.addEventListener("click", () => {
        input.checked = false;
        if (
          groupName === "category" &&
          readSelections().category.length === 0
        ) {
          allCategoriesBox.checked = true;
        }
        applyFilters();
      });

      chipsBox.append(chip);
    });
  });
}

function applyFilters() {
  const selections = readSelections();
  const visibleCards = matchingCards(selections);
  const isFiltered = hasActiveFilters(selections);
  const visibleSet = new Set(visibleCards);

  cards.forEach((card) => {
    card.hidden = !visibleSet.has(card);
  });

  emptyMessage.hidden = visibleCards.length !== 0;
  pager.hidden = isFiltered;
  updateResultsCount(visibleCards.length, isFiltered);
  renderChips(selections);
  updatePreview();
}

function handleFilterChange(event) {
  const input = event.target;
  if (!(input instanceof HTMLInputElement) || !input.name) return;

  if (input.name === "category") {
    if (input === allCategoriesBox && input.checked) {
      categoryBoxes.forEach((box) => {
        if (box !== allCategoriesBox) box.checked = false;
      });
    } else if (input.checked) {
      allCategoriesBox.checked = false;
    } else if (readSelections().category.length === 0) {
      allCategoriesBox.checked = true;
    }
  }

  updatePreview();
}

function resetAll() {
  filterPanel
    .querySelectorAll('input[type="checkbox"], input[type="radio"]')
    .forEach((input) => {
      input.checked = false;
    });

  allCategoriesBox.checked = true;
  applyFilters();
}

filterPanel.addEventListener("change", handleFilterChange);
clearButton.addEventListener("click", resetAll);
emptyReset.addEventListener("click", resetAll);

submitButton.addEventListener("click", () => {
  applyFilters();
  grid.scrollIntoView({ behavior: "smooth", block: "start" });
});

const cartButton = document.querySelector(".nav__cart");
const cartBadge = document.querySelector(".cart__count");
const cartDialog = document.getElementById("cart-dialog");
const cartDialogCount = document.getElementById("cart-dialog-count");
const cartItemsContainer = document.getElementById("cart-items");
const cartEmpty = document.getElementById("cart-empty");
const cartSubtotal = document.getElementById("cart-subtotal");
const cartCloseButton = document.querySelector(".cart-dialog__close");
const cartCheckoutButton = document.getElementById("cart-checkout");
const checkoutNotice = document.getElementById("checkout-notice");
let cartItems = [];

function updateCart() {
  cartBadge.textContent = cartItems.length.toLocaleString("en-US");
  cartDialogCount.textContent = cartItems.length.toLocaleString("en-US");
  cartItemsContainer.replaceChildren();

  const subtotal = cartItems.reduce((sum, card) => {
    const price = card.querySelector(".price__now").textContent;
    return sum + Number(price.replace(/[^\d.]/g, ""));
  }, 0);

  cartItems.forEach((card) => {
    const item = document.createElement("article");
    const details = document.createElement("div");
    const title = document.createElement("p");
    const price = document.createElement("p");
    const removeButton = document.createElement("button");

    item.className = "cart-item";
    details.className = "cart-item__details";
    title.className = "cart-item__title";
    title.textContent = card.querySelector(".card__title").textContent.trim();
    price.className = "cart-item__price";
    price.textContent = card.querySelector(".price__now").textContent.trim();
    removeButton.className = "cart-item__remove";
    removeButton.type = "button";
    removeButton.textContent = "Remove";
    removeButton.setAttribute("aria-label", "Remove " + title.textContent);

    details.append(title, price);
    item.append(details, removeButton);
    cartItemsContainer.append(item);

    removeButton.addEventListener("click", () => {
      cartItems = cartItems.filter((cartCard) => cartCard !== card);
      updateCart();
    });
  });

  cartEmpty.hidden = cartItems.length !== 0;
  cartCheckoutButton.disabled = cartItems.length === 0;
  checkoutNotice.hidden = true;
  checkoutNotice.textContent = "";
  cartSubtotal.textContent = new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(subtotal);

  cards.forEach((card) => {
    const button = card.querySelector(".btn-cart");
    const isAdded = cartItems.includes(card);
    button.disabled = isAdded;
    button.classList.toggle("is-added", isAdded);
    button.setAttribute("aria-pressed", String(isAdded));
    button.textContent = isAdded ? "Added" : "Add to cart";
  });
}

cards.forEach((card) => {
  card.querySelector(".btn-cart").addEventListener("click", () => {
    if (!cartItems.includes(card)) {
      cartItems.push(card);
      updateCart();
    }
  });
});

cartButton.addEventListener("click", () => {
  if (!cartDialog.open) cartDialog.showModal();
});

cartCloseButton.addEventListener("click", () => {
  cartDialog.close();
});

cartCheckoutButton.addEventListener("click", () => {
  if (cartItems.length === 0) return;

  checkoutNotice.textContent =
    "Checkout isn't connected yet. No payment has been taken.";
  checkoutNotice.hidden = false;
});

cartDialog.addEventListener("click", (event) => {
  if (event.target === cartDialog) cartDialog.close();
});

const profileTrigger = document.getElementById("profile-menu-trigger");
const profileDropdown = document.getElementById("profile-dropdown");
const profileSignout = document.getElementById("profile-signout");

function setProfileMenu(open) {
  profileDropdown.hidden = !open;
  profileTrigger.setAttribute("aria-expanded", String(open));
  if (open) {
    profileDropdown.querySelector("[role='menuitem']").focus();
  }
}

profileTrigger.addEventListener("click", () => {
  setProfileMenu(profileDropdown.hidden);
});

document.addEventListener("click", (event) => {
  if (!event.target.closest(".profile-menu")) setProfileMenu(false);
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !profileDropdown.hidden) {
    setProfileMenu(false);
    profileTrigger.focus();
  }
});

profileSignout.addEventListener("click", () => {
  setProfileMenu(false);
  profileSignout.lastChild.textContent = " Signed out";
  window.setTimeout(() => {
    profileSignout.lastChild.textContent = " Sign out";
  }, 1800);
});

const footerFilters = new URLSearchParams(window.location.search);
const footerCategory = categoryBoxes.find(
  (box) => box.value === footerFilters.get("category"),
);
const footerPrice = [...filterPanel.querySelectorAll('input[name="price"]')].find(
  (box) => box.value === footerFilters.get("price"),
);

if (footerCategory && footerCategory !== allCategoriesBox) {
  footerCategory.checked = true;
  allCategoriesBox.checked = false;
}

if (footerPrice) footerPrice.checked = true;

updateCart();
applyFilters();
