/* ==========================================================================
   KABANATA ABOUT US: BEHIND THE SHELF (Frontend/js/team.js)
   Extracted from original script.js — Team Data, Shelf Covers & Turn.js Flipbook
   ========================================================================== */

/* ==================== ABOUT US NAVIGATION ==================== */
function showAboutUs() {
  if (document.getElementById("view-team")) {
    history.pushState({ page: "team" }, "", "#view-team");

    if (typeof switchTab === "function") {
      switchTab("team");
    }
    renderTeamBooks();

    const openBook = document.getElementById("teamOpenBook");
    const landing = document.getElementById("teamLanding");

    openBook?.classList.add("hidden");
    landing?.classList.remove("hidden");

    window.scrollTo({ top: 0, behavior: "smooth" });
  } else {
    window.location.href = "index.html#view-team";
  }
}

/* ==================== BEHIND THE SHELF: TEAM MEMBERS ==================== */
const teamMembers = [
  {
    role: "Scrum Master",
    firstName: "Romar",
    lastName: "M. Gallaza",
    photo: "assets/gallaza.jpg",
    bio: "A third-year BS Computer Science student at the Polytechnic University of the Philippines – Manila who enjoys sharing his weird ideas and bringing them to life, as well as leading group activities toward success. For Kabanata, Romar led the creation of the platform's main tabs and guided the direction the group took in each sprint of the design process.  ",
    favoriteBook: "The Hunger Games Book Series by Suzanne Collins,<br>The Seven Sisters by Lucinda Riley",
    contact: "<b>Email</b>: romargallaza610@gmail.com<br><b>GitHub</b>: Romar-jpg <br><b>LinkedIn</b>: https://www.linkedin.com/in/romar-gallaza-729b5a386/ <br>"
  },
  {
    role: "Product Owner",
    firstName: "Jasmine",
    lastName: "Rose A. Lague",
    photo: "assets/Lague.jpg",
    bio: "A 3rd-year Computer Science student from PUP Manila who is interested in Data Analytics and Web Development, exploring how insights can improve web experiences. For Kabanata, she helped to manage project backlogs and documented meetings, ensuring that the website aligned with its goals.",
    favoriteBook: "Debut or Die by DS.Back",
    contact: "<b>Email</b>: jasmineroselague39@gmail.com<br><b>GitHub</b>: rosymin<br><b>LinkedIn</b>: https://www.linkedin.com/in/jasmine-rose-lague-769b852b9/<br>"
  },
  {
    role: "Developer",
    firstName: "Armie",
    lastName: "Selestine C. Cerrafon",
    photo: "assets/ac.jpg",
    bio: "Armie is a third-year Computer Science student with an interest in data science, where she can find significance in figures. In her free time, she loves learning new skills especially when it involves creating. Outside of tech, she is a music and art enthusiast, appreciating them in all their unique forms. She enjoys finding ways to integrate her love for art and tech, and she demonstrated that in this project, Kabanata, where she took part in the development and UI/UX design of the platform.",
    favoriteBook: "The Kite Runner by Khaled Hosseini",
    contact: "<b>Email</b>: armie.cerrafon@gmail.com<br><b>GitHub</b>: derpis404<br>"
  },
  {
    role: "Developer",
    firstName: "Cyrus",
    lastName: "Jacob C. Magpantay",
    photo: "assets/magpantay.jpg",
    bio: "A third-year Computer Science student from PUP Sta Mesa who's interested in the field of data science in finding useful insights and data to create efficient solutions. For the development of Kabanata, he took on the role of the developer, focusing on the overall aspect and function of the web application.",
    favoriteBook: "The Perks of Being a Wallflower by Stephen Chbosky",
    contact: "<b>Email</b>: cyrusjacob1001@gmail.com<br><b>GitHub</b>: cyrusinthesun/<br>"
  },
  {
    role: "Developer",
    firstName: "Aaron",
    lastName: "Kerk P. Mendoza",
    photo: "assets/mendoza.jpg",
    bio: "An aspiring creative director and web developer from Quezon City, Philippines, whose priorities are integrating the intricate nature of technological systems in arts, particularly in the field of advertising and communication arts. As his first major project, Aaron was one of those who took charge in developing Kabanata.",
    favoriteBook: "Sharp Objects by Gillian Flynn",
    contact: "<b>Email</b>: aaronkerkm@gmail.com<br><b>GitHub</b>: lhadypirena<br>"
  }
];

let currentTeamMemberIndex = 0;
let teamFlipbookInitialized = false;

// Create the individual book pages
function renderTeamFlipbook() {
  const flipbook = document.getElementById("teamFlipbook");
  if (!flipbook) return;

  let pages = `
    <div class="team-flip-page team-front-cover">
    </div>
  `;

  teamMembers.forEach((member, index) => {
    pages += `
      <div class="team-flip-page team-profile-page">
        <div class="team-profile-content">
          <p class="team-page-label">MEET THE TEAM · ${index + 1}</p>
          <p class="team-profile-role">${member.role}</p>
          <img src="${member.photo}" alt="${member.firstName} ${member.lastName}">
          <h2>${member.firstName}</h2>
          <p class="team-profile-lastname">${member.lastName}</p>
        </div>
      </div>

      <div class="team-flip-page team-bio-page">
        <div class="team-bio-content">
          <h2>Meet ${member.firstName}!</h2>
          <div class="team-bio-divider"></div>
          <p class="team-member-bio">${member.bio}</p>
          <div class="team-member-favorite">
            <strong>Favorite Book</strong>
            <p>${member.favoriteBook || "Not specified"}</p>
          </div>
          <div class="team-member-contact">
            <strong>Get in touch</strong>
            <p>${member.contact}</p>
          </div>
          <span class="team-page-number">${index + 1}</span>
        </div>
      </div>
    `;
  });

  flipbook.innerHTML = pages;
}

// Create the five book covers on the shelf
function renderTeamBooks() {
  const collection = document.getElementById("teamBookCollection");
  if (!collection) return;

  collection.innerHTML = teamMembers.map((member, index) => `
    <button type="button" class="team-member-book"
      onclick="openTeamBook(${index})">
      <div class="team-book-cover">
        <p class="team-book-role">${member.role}</p>
        <img src="${member.photo}" alt="${member.firstName} ${member.lastName}">
        <h2>${member.firstName}</h2>
        <p class="team-book-lastname">${member.lastName}</p>
      </div>
    </button>
  `).join("");

  if (!teamFlipbookInitialized) {
    renderTeamFlipbook();
  }
}

// Update the member indicator
function updateTeamPageIndicator() {
  const currentPage = currentTeamMemberIndex + 1;
  const totalPages = teamMembers.length;

  document.getElementById("teamPageIndicator").textContent =
    `${currentPage} / ${totalPages}`;

  const prevButton = document.getElementById("teamPrevBtn");
  const nextButton = document.getElementById("teamNextBtn");

  // Previous button
  prevButton.textContent =
    currentTeamMemberIndex === 0
      ? `← Jump to Page ${totalPages}`
      : "← Previous";

  // Next button
  nextButton.textContent =
    currentTeamMemberIndex === totalPages - 1
      ? "Jump to Page 1 →"
      : "Next →";
}

// Initialize Turn.js after the book becomes visible
function initializeTeamFlipbook() {
  const flipbook = $("#teamFlipbook");

  if (teamFlipbookInitialized) {
    flipbook.turn("page", currentTeamMemberIndex * 2 + 2);
    return;
  }

  const bookWidth = Math.min(1000, flipbook[0].clientWidth);
  const alignedBookWidth = bookWidth - (bookWidth % 2);

  flipbook.turn({
    width: alignedBookWidth,
    height: 520,
    display: "double",
    autoCenter: true,
    gradients: true,
    acceleration: true,
    elevation: 50,
    duration: 1000,

    when: {
      turned: function (event, page) {
        if (page >= 2 && page <= teamMembers.length * 2 + 1) {
          currentTeamMemberIndex = Math.floor((page - 2) / 2);
          updateTeamPageIndicator();
        }
      }
    }
  });

  teamFlipbookInitialized = true;
  flipbook.turn("page", currentTeamMemberIndex * 2 + 2);
}

// Open a selected member's book
function openTeamBook(index) {
  if (index < 0 || index >= teamMembers.length) return;

  currentTeamMemberIndex = index;

  const landing = document.getElementById("teamLanding");
  const openBook = document.getElementById("teamOpenBook");

  if (!openBook.classList.contains("hidden")) {
    $("#teamFlipbook").turn("page", index * 2 + 2);
    updateTeamPageIndicator();
    return;
  }

  landing.classList.remove("team-shelf-exit");
  openBook.classList.remove("team-book-enter");

  landing.classList.add("team-shelf-exit");

  setTimeout(() => {
    landing.classList.add("hidden");
    landing.classList.remove("team-shelf-exit");

    openBook.classList.remove("hidden");

    void openBook.offsetWidth;

    openBook.classList.add("team-book-enter");

    initializeTeamFlipbook();
    updateTeamPageIndicator();
  }, 300);

  window.scrollTo({ top: 0, behavior: "smooth" });
}

function changeTeamMemberWithFade(index) {
  const flipbook = document.getElementById("teamFlipbook");

  flipbook.classList.add("team-flipbook-resetting");

  setTimeout(() => {
    currentTeamMemberIndex = index;

    $("#teamFlipbook").turn("page", index * 2 + 2);
    updateTeamPageIndicator();

    flipbook.classList.remove("team-flipbook-resetting");
  }, 200);
}

// Turn to the previous member
function previousTeamMember() {
  const previousIndex =
    (currentTeamMemberIndex - 1 + teamMembers.length) % teamMembers.length;

  const isLooping = currentTeamMemberIndex === 0;

  if (isLooping) {
    changeTeamMemberWithFade(previousIndex);
  } else {
    currentTeamMemberIndex = previousIndex;
    $("#teamFlipbook").turn("page", previousIndex * 2 + 2);
  }
}

// Turn to the next member
function nextTeamMember() {
  const nextIndex =
    (currentTeamMemberIndex + 1) % teamMembers.length;

  const isLooping =
    currentTeamMemberIndex === teamMembers.length - 1;

  if (isLooping) {
    changeTeamMemberWithFade(nextIndex);
  } else {
    currentTeamMemberIndex = nextIndex;
    $("#teamFlipbook").turn("page", nextIndex * 2 + 2);
  }
}

// Close the book and return to the shelf
function closeTeamBook() {
  const landing = document.getElementById("teamLanding");
  const openBook = document.getElementById("teamOpenBook");

  openBook.classList.remove("team-book-enter");
  openBook.classList.add("team-book-exit");

  setTimeout(() => {
    openBook.classList.add("hidden");
    openBook.classList.remove("team-book-exit");

    landing.classList.remove("hidden");
    landing.classList.remove("team-shelf-return");

    void landing.offsetWidth;

    landing.classList.add("team-shelf-return");
  }, 380);

  window.scrollTo({ top: 0, behavior: "smooth" });
}

document.addEventListener("DOMContentLoaded", () => {
  renderTeamBooks();
});
