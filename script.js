"use strict";
(() => {
  const $ = (selector, scope = document) => scope.querySelector(selector);
  const $$ = (selector, scope = document) => [...scope.querySelectorAll(selector)];
  const EMAIL = "admin@joylifecareservicesltd.co.uk";
  const WHATSAPP = "447939646662";
  const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  const menu = $(".menu-toggle");
  const nav = $("#nav-menu");
  const setMenu = (open) => {
    menu.setAttribute("aria-expanded", String(open));
    nav.classList.toggle("open", open);
  };
  menu.addEventListener("click", () => setMenu(menu.getAttribute("aria-expanded") !== "true"));
  $$("a", nav).forEach(link => link.addEventListener("click", () => setMenu(false)));
  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && menu.getAttribute("aria-expanded") === "true") {
      setMenu(false); menu.focus();
    }
  });
  document.addEventListener("click", e => {
    if (!nav.contains(e.target) && !menu.contains(e.target)) setMenu(false);
  });
  window.addEventListener("resize", () => { if (window.innerWidth > 780) setMenu(false); });

  // Keep the navigation current without changing the URL while scrolling.
  const navLinks = $$('a[href^="#"]', nav);
  if ("IntersectionObserver" in window) {
    const sections = navLinks.map(a => $(a.getAttribute("href"))).filter(Boolean);
    const observer = new IntersectionObserver(entries => {
      entries.filter(e => e.isIntersecting).forEach(e => {
        navLinks.forEach(a => a.classList.toggle("active", a.getAttribute("href") === "#" + e.target.id));
      });
    }, {rootMargin: "-120px 0px -52% 0px"});
    sections.forEach(section => observer.observe(section));
  }
  $("#year").textContent = new Date().getFullYear();

  // Biography has a native details control, and the featured CTA opens it.
  $("#open-bio").addEventListener("click", () => {
    $("#founder-biography").open = true;
  });

  // Enquiries intentionally open an email or WhatsApp message; no false submission.
  $$(".service-enquiry").forEach(link => link.addEventListener("click", () => {
    $("#enquiry-service").value = link.dataset.service;
  }));
  $("#enquiry-form").addEventListener("submit", e => {
    e.preventDefault();
    const form = e.currentTarget;
    if (!form.reportValidity()) return;
    const data = new FormData(form);
    const message = `Hello Joy Life Care Services,\n\nMy name is ${data.get("name").trim()}. I would like to enquire about ${data.get("service")}.\n\n${data.get("message").trim()}\n\nThank you.`;
    const method = e.submitter?.value || "email";
    if (method === "whatsapp") {
      window.open(`https://wa.me/${WHATSAPP}?text=${encodeURIComponent(message)}`, "_blank", "noopener,noreferrer");
      $("#enquiry-status").textContent = "WhatsApp opens in a new tab. Please send the prepared message there.";
    } else {
      location.href = `mailto:${EMAIL}?subject=${encodeURIComponent("Care enquiry — " + data.get("service"))}&body=${encodeURIComponent(message)}`;
      $("#enquiry-status").textContent = "Your email application should open. Please send the prepared message there.";
    }
  });

  // Accessible horizontal review carousel: keyboard, swipe and labelled buttons.
  const track = $("#review-track"), prev = $("#review-prev"), next = $("#review-next"), position = $("#review-position");
  const cards = () => $$(".review-card", track);
  const updateCarousel = () => {
    const items = cards();
    const view = track.getBoundingClientRect();
    const visible = items.map((card, i) => ({i, rect: card.getBoundingClientRect()}))
      .filter(({rect}) => rect.right > view.left + 12 && rect.left < view.right - 12);
    const first = visible[0]?.i || 0, last = visible.at(-1)?.i ?? first;
    position.textContent = `Reviews ${first + 1}${last > first ? "–" + (last + 1) : ""} of ${items.length}`;
    prev.disabled = track.scrollLeft < 4;
    next.disabled = track.scrollLeft + track.clientWidth >= track.scrollWidth - 5;
  };
  const scrollReviews = (direction) => {
    const first = cards()[0];
    if (!first) return;
    const gap = Number.parseFloat(getComputedStyle(track).gap) || 0;
    const by = first.getBoundingClientRect().width + gap;
    track.scrollBy({left: direction * by, behavior: prefersReduced.matches ? "instant" : "smooth"});
  };
  prev.addEventListener("click", () => scrollReviews(-1));
  next.addEventListener("click", () => scrollReviews(1));
  track.addEventListener("scroll", updateCarousel, {passive: true});
  track.addEventListener("keydown", e => {
    if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
      e.preventDefault(); scrollReviews(e.key === "ArrowRight" ? 1 : -1);
    }
  });
  window.addEventListener("resize", updateCarousel);
  updateCarousel();

  // Dialogs and review submission.
  const reviewDialog = $("#review-dialog"), privacyDialog = $("#privacy-dialog");
  const form = $("#review-form"), status = $("#review-status"), modeText = $("#review-mode");
  const photoInput = $("#review-photo"), preview = $("#photo-preview"), thumb = $("#photo-thumb");
  const submit = $("#review-submit");
  let reviewApi = false, photoURL = "";
  let returnFocus = null;
  const openDialog = (dialog, trigger) => {
    returnFocus = trigger;
    dialog.showModal();
    document.body.style.overflow = "hidden";
  };
  $$("[data-review-open]").forEach(button => button.addEventListener("click", () => openDialog(reviewDialog, button)));
  $$("[data-privacy-open]").forEach(button => button.addEventListener("click", () => openDialog(privacyDialog, button)));
  $$("[data-dialog-close]").forEach(button => button.addEventListener("click", () => button.closest("dialog").close()));
  [reviewDialog, privacyDialog].forEach(dialog => {
    dialog.addEventListener("close", () => {
      document.body.style.overflow = "";
      returnFocus?.focus();
    });
    dialog.addEventListener("click", e => {
      if (e.target === dialog) {
        const r = dialog.getBoundingClientRect();
        if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dialog.close();
      }
    });
  });
  function setStatus(message, error = false) {
    status.textContent = message;
    status.classList.toggle("error", error);
  }
  function clearPhoto() {
    if (photoURL) URL.revokeObjectURL(photoURL);
    photoURL = ""; photoInput.value = "";
    preview.hidden = true; thumb.removeAttribute("src");
  }
  $("#remove-photo").addEventListener("click", clearPhoto);
  photoInput.addEventListener("change", async () => {
    if (photoURL) URL.revokeObjectURL(photoURL);
    photoURL = ""; preview.hidden = true;
    const file = photoInput.files?.[0];
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 2 * 1024 * 1024) {
      clearPhoto(); setStatus("Please choose a JPG, PNG or WebP photograph no larger than 2 MB.", true); return;
    }
    photoURL = URL.createObjectURL(file);
    thumb.src = photoURL;
    preview.hidden = false;
    setStatus("");
  });
  const ratingInputs = $$('input[name="rating"]', form);
  const refreshStars = () => {
    const value = Number($('input[name="rating"]:checked', form)?.value || 0);
    ratingInputs.forEach(input => input.nextElementSibling.classList.toggle("selected", Number(input.value) <= value));
    $("#rating-caption").textContent = value ? `${value} of 5 stars` : "Choose 1 to 5 stars";
  };
  ratingInputs.forEach(input => input.addEventListener("change", refreshStars));

  function appendReview(item) {
    const card = document.createElement("article");
    card.className = "review-card";
    const stars = document.createElement("div");
    stars.className = "review-stars"; stars.textContent = "★".repeat(item.rating) + "☆".repeat(5 - item.rating);
    stars.setAttribute("aria-label", `${item.rating} out of 5 stars`);
    const quote = document.createElement("blockquote");
    quote.textContent = "“" + item.review + "”";
    const person = document.createElement("div");
    person.className = "review-person";
    if (item.photo && /^data:image\/(jpeg|png|webp);base64,/.test(item.photo)) {
      const image = document.createElement("img");
      image.src = item.photo; image.alt = ""; image.loading = "lazy"; person.append(image);
    } else {
      const avatar = document.createElement("div"); avatar.className = "review-initials";
      avatar.textContent = item.name.split(/\s+/).slice(0, 2).map(n => n[0] || "").join("").toUpperCase();
      avatar.setAttribute("aria-hidden", "true"); person.append(avatar);
    }
    const identity = document.createElement("div");
    const name = document.createElement("strong"); name.textContent = item.name;
    identity.append(name);
    if (item.location) { const location = document.createElement("span"); location.textContent = item.location; identity.append(location); }
    person.append(identity); card.append(stars, quote, person); track.append(card);
  }
  async function configureReviews() {
    try {
      if (location.protocol === "file:") throw new Error("Static preview");
      const response = await fetch("/api/reviews", {headers: {"Accept": "application/json"}, cache: "no-store"});
      if (!response.ok || !response.headers.get("content-type")?.includes("application/json")) throw new Error("Static mode");
      const data = await response.json();
      if (!Array.isArray(data.reviews)) throw new Error("Invalid response");
      reviewApi = data.acceptingReviews === true;
      data.reviews.forEach(item => appendReview(item));
      updateCarousel();
    } catch { reviewApi = false; }
    submit.textContent = reviewApi ? "Submit review for moderation" : "Prepare email review";
    modeText.textContent = reviewApi
      ? "Your review will be sent privately for moderation; it will not be published automatically."
      : "Email mode: opens a draft in your email application. If you selected a photograph, attach it manually before sending. No review is sent until you send the email.";
  }
  configureReviews();
  // Re-encode customer photo uploads in the browser to remove EXIF metadata,
  // create a small display image and avoid sending the original file.
  const photoForReview = file => new Promise((resolve, reject) => {
    const image = new Image(), source = URL.createObjectURL(file);
    image.onload = () => {
      try {
        const factor = Math.min(1, 900 / Math.max(image.naturalWidth, image.naturalHeight));
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(image.naturalWidth * factor));
        canvas.height = Math.max(1, Math.round(image.naturalHeight * factor));
        const context = canvas.getContext("2d");
        context.fillStyle = "#ffffff";
        context.fillRect(0, 0, canvas.width, canvas.height);
        context.drawImage(image, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", 0.86));
      } catch { reject(new Error("Unable to process the selected photograph.")); }
      finally { URL.revokeObjectURL(source); }
    };
    image.onerror = () => { URL.revokeObjectURL(source); reject(new Error("The selected photograph could not be opened.")); };
    image.src = source;
  });
  form.addEventListener("submit", async e => {
    e.preventDefault();
    if (!form.reportValidity()) return;
    const d = new FormData(form);
    const payload = {
      name: String(d.get("name")).trim(), location: String(d.get("location")).trim(),
      email: String(d.get("email")).trim(), service: String(d.get("service")),
      rating: Number(d.get("rating")), review: String(d.get("review")).trim(),
      consent: d.get("consent") === "on", photo: ""
    };
    if (!payload.name || payload.review.length < 10) {setStatus("Enter your name and at least 10 characters of feedback.", true); return;}
    if (!reviewApi) {
      const body = `Name: ${payload.name}\nTown/city: ${payload.location || "Not supplied"}\nEmail: ${payload.email}\nService: ${payload.service}\nRating: ${payload.rating}/5\n\nReview:\n${payload.review}\n\nConsent to moderation and publication of review details (excluding email): yes.${photoInput.files?.length ? "\nPhoto: I will attach my photo manually." : ""}`;
      location.href = `mailto:${EMAIL}?subject=${encodeURIComponent("Customer review for Joy Life Care Services")}&body=${encodeURIComponent(body)}`;
      setStatus("Your email draft should open. Attach your selected photo if applicable, then send it yourself. Your review has not yet been submitted.");
      return;
    }
    submit.disabled = true; setStatus("Submitting your review…");
    try {
      if (photoInput.files?.[0]) payload.photo = await photoForReview(photoInput.files[0]);
      const response = await fetch("/api/reviews", {
        method: "POST", headers: {"Content-Type": "application/json"}, body: JSON.stringify(payload)
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Unable to submit review.");
      form.reset(); clearPhoto(); refreshStars();
      setStatus("Thank you! Your review has been received and is awaiting moderation.");
    } catch (error) {
      setStatus(error.message || "Unable to submit your review. Please try again or contact us directly.", true);
    } finally {submit.disabled = false;}
  });
})();
