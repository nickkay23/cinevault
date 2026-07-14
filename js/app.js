import {
    getTrending,
    searchTMDB,
    getTitleDetails
} from "./api.js"


// ======================================================
// IMAGE SETTINGS
// ======================================================

const POSTER_URL =
    "https://image.tmdb.org/t/p/w500"

const BACKDROP_URL =
    "https://image.tmdb.org/t/p/w780"

const PLACEHOLDER_POSTER =
    "https://placehold.co/500x750/181e2a/f5f7fb?text=No+Poster"


// ======================================================
// GENRES
// ======================================================

const GENRE_MAP = {
    28: "Action",
    12: "Adventure",
    16: "Animation",
    35: "Comedy",
    80: "Crime",
    18: "Drama",
    27: "Horror",
    878: "Science Fiction",
    10765: "Science Fiction"
}


// ======================================================
// SAVED DATA
// ======================================================

const savedRatings =
    JSON.parse(
        localStorage.getItem("cineVaultTmdbRatings")
    ) || {}


// ======================================================
// APP STATE
// ======================================================

const state = {
    titles: [],
    selectedType: "both",
    selectedGenre: "All",
    selectedTitle: null,
    ratings: savedRatings
}

let searchTimer


// ======================================================
// PAGE ELEMENTS
// ======================================================

const movieGrid =
    document.getElementById("movie-grid")

const statusMessage =
    document.getElementById("status-message")

const searchInput =
    document.getElementById("search-input")

const searchButton =
    document.getElementById("search-button")

const typeToggle =
    document.getElementById("type-toggle")

const filterRow =
    document.getElementById("filter-row")


// ======================================================
// FEATURED FILM ELEMENTS
// ======================================================

const featuredPanel =
    document.querySelector(".featured-panel")

const featuredImage =
    document.getElementById("featured-image")

const featuredCaption =
    document.getElementById("featured-caption")

const featuredTitle =
    document.getElementById("featured-title")

const featuredMeta =
    document.getElementById("featured-meta")

const featuredScore =
    document.getElementById("featured-score")


// ======================================================
// STAT ELEMENTS
// ======================================================

const movieTotal =
    document.getElementById("movie-total")

const ratedTotal =
    document.getElementById("rated-total")

const watchlistTotal =
    document.getElementById("watchlist-total")


// ======================================================
// MODAL ELEMENTS
// ======================================================

const movieModal =
    document.getElementById("movie-modal")

const modalPoster =
    document.getElementById("modal-poster")

const modalYear =
    document.getElementById("modal-year")

const modalTitle =
    document.getElementById("modal-title")

const modalGenre =
    document.getElementById("modal-genre")

const modalRuntime =
    document.getElementById("modal-runtime")

const modalScore =
    document.getElementById("modal-score")

const modalDescription =
    document.getElementById("modal-description")

const modalExtra =
    document.getElementById("modal-extra")

const modalStars =
    document.getElementById("modal-stars")


// ======================================================
// STORAGE
// ======================================================

function saveRatings() {
    localStorage.setItem(
        "cineVaultTmdbRatings",
        JSON.stringify(state.ratings)
    )
}


// ======================================================
// TITLE HELPERS
// ======================================================

function determineType(item) {
    if (item.media_type === "tv") {
        return "series"
    }

    if (item.media_type === "movie") {
        return "movie"
    }

    if (item.first_air_date !== undefined) {
        return "series"
    }

    return "movie"
}


function getRatingKey(id, type) {
    return `${type}-${id}`
}


function normalizeTitle(item) {
    const type =
        determineType(item)

    const title =
        item.title ||
        item.name ||
        "Unknown title"

    const date =
        item.release_date ||
        item.first_air_date ||
        ""

    const score =
        typeof item.vote_average === "number" &&
            item.vote_average > 0
            ? item.vote_average.toFixed(1)
            : "—"

    const poster =
        item.poster_path
            ? `${POSTER_URL}${item.poster_path}`
            : PLACEHOLDER_POSTER

    const backdrop =
        item.backdrop_path
            ? `${BACKDROP_URL}${item.backdrop_path}`
            : poster

    return {
        id: item.id,
        title,
        year:
            date.slice(0, 4) || "Unknown",
        type,
        typeLabel:
            type === "series"
                ? "TV Series"
                : "Movie",
        score,
        overview:
            item.overview ||
            "No synopsis is available.",
        poster,
        backdrop
    }
}


// ======================================================
// MOVIE CARDS
// ======================================================

function createCard(item) {
    const title =
        normalizeTitle(item)

    const ratingKey =
        getRatingKey(
            title.id,
            title.type
        )

    const personalRating =
        Number(
            state.ratings[ratingKey] || 0
        )

    return `
        <article class="movie-card">
            <button
                class="poster"
                type="button"
                data-details-id="${title.id}"
                data-details-type="${title.type}"
                aria-label="View details for ${title.title}"
            >
                <img
                    src="${title.poster}"
                    alt="${title.title} poster"
                    loading="lazy"
                    onerror="
                        this.onerror = null;
                        this.src = '${PLACEHOLDER_POSTER}';
                    "
                >

                <div class="poster-overlay"></div>

                <span class="score-pill">
                    ★ ${title.score}
                </span>

                <span class="poster-title">
                    ${title.title}
                </span>
            </button>

            <div class="movie-info">
                <div class="movie-title-row">
                    <button
                        class="card-title-button"
                        type="button"
                        data-details-id="${title.id}"
                        data-details-type="${title.type}"
                    >
                        <h3>${title.title}</h3>
                    </button>
                </div>

                <div class="movie-meta">
                    <span>
                        ${title.year} · ${title.typeLabel}
                    </span>

                    ${personalRating
            ? `
                                <span>
                                    Your rating:
                                    ${personalRating}/5
                                </span>
                            `
            : ""
        }
                </div>
            </div>
        </article>
    `
}


function renderTitles(items) {
    state.titles = items

    if (!items.length) {
        movieGrid.innerHTML = `
            <div class="empty-state">
                <strong>No titles found.</strong>
                <span>Try another search or category.</span>
            </div>
        `

        movieTotal.textContent = "0"
        updateStats()
        return
    }

    movieGrid.innerHTML =
        items
            .map(createCard)
            .join("")

    movieTotal.textContent =
        String(items.length)

    updateStats()
}


// ======================================================
// STATS
// ======================================================

function updateStats() {
    const numberRated =
        Object.values(state.ratings)
            .filter(
                rating =>
                    Number(rating) > 0
            )
            .length

    ratedTotal.textContent =
        String(numberRated)

    // Watchlist will be reconnected later.
    watchlistTotal.textContent = "0"
}


// ======================================================
// FEATURED FILM
// ======================================================

function updateFeatured(item) {
    if (!item) {
        featuredImage.src =
            PLACEHOLDER_POSTER

        featuredCaption.textContent =
            "NO TITLE"

        featuredTitle.textContent =
            "Nothing available"

        featuredMeta.textContent =
            "Try another search"

        featuredScore.textContent =
            "—"

        featuredPanel.removeAttribute(
            "data-details-id"
        )

        featuredPanel.removeAttribute(
            "data-details-type"
        )

        featuredPanel.style.cursor =
            "default"

        return
    }

    const title =
        normalizeTitle(item)

    featuredPanel.dataset.detailsId =
        title.id

    featuredPanel.dataset.detailsType =
        title.type

    featuredPanel.style.cursor =
        "pointer"

    featuredImage.src =
        title.backdrop

    featuredImage.alt =
        `${title.title} artwork`

    featuredImage.onerror = () => {
        featuredImage.onerror = null
        featuredImage.src =
            PLACEHOLDER_POSTER
    }

    featuredCaption.textContent =
        title.title.toUpperCase()

    featuredTitle.textContent =
        title.title

    featuredMeta.textContent =
        `${title.year} · ${title.typeLabel}`

    featuredScore.textContent =
        title.score
}


// ======================================================
// FILTERING
// ======================================================

function filterValidResults(results) {
    return results.filter(item => {
        const type =
            determineType(item)

        return (
            type === "movie" ||
            type === "series"
        )
    })
}


function applyTypeFilter(items) {
    if (state.selectedType === "both") {
        return items
    }

    return items.filter(
        item =>
            determineType(item) ===
            state.selectedType
    )
}


function applyGenreFilter(items) {
    if (state.selectedGenre === "All") {
        return items
    }

    return items.filter(item => {
        const genreIds =
            item.genre_ids || []

        return genreIds.some(
            id =>
                GENRE_MAP[id] ===
                state.selectedGenre
        )
    })
}


// ======================================================
// MODAL RATING STARS
// ======================================================

function createModalStars(id, type) {
    const ratingKey =
        getRatingKey(id, type)

    const currentRating =
        Number(
            state.ratings[ratingKey] || 0
        )

    const stars =
        [1, 2, 3, 4, 5]

    return `
        <div class="stars">
            ${stars
            .map(star => `
                    <button
                        class="star-button ${star <= currentRating
                    ? "active"
                    : ""
                }"
                        type="button"
                        data-modal-rating="${star}"
                        data-rating-id="${id}"
                        data-rating-type="${type}"
                        aria-label="Rate ${star} out of 5"
                    >
                        ★
                    </button>
                `)
            .join("")}
        </div>
    `
}


function formatRuntime(details, type) {
    if (type === "series") {
        const runtime =
            details.episode_run_time?.[0]

        return runtime
            ? `${runtime} min episodes`
            : "Runtime unavailable"
    }

    return details.runtime
        ? `${details.runtime} min`
        : "Runtime unavailable"
}


// ======================================================
// MODAL
// ======================================================

async function openTitleModal(id, type) {
    movieModal.classList.remove("hidden")
    document.body.classList.add("modal-open")

    modalTitle.textContent =
        "Loading..."

    modalDescription.textContent =
        "Loading synopsis and details."

    modalGenre.textContent = ""
    modalRuntime.textContent = ""
    modalScore.textContent = "—"
    modalExtra.textContent = ""
    modalStars.innerHTML = ""

    try {
        const details =
            await getTitleDetails(id, type)

        state.selectedTitle = {
            id,
            type
        }

        const title =
            details.title ||
            details.name ||
            "Unknown title"

        const date =
            details.release_date ||
            details.first_air_date ||
            ""

        const genres =
            details.genres
                ?.map(
                    genre => genre.name
                )
                .join(", ") ||
            "Genre unavailable"

        const score =
            typeof details.vote_average ===
                "number" &&
                details.vote_average > 0
                ? details.vote_average.toFixed(1)
                : "—"

        const poster =
            details.backdrop_path
                ? `${BACKDROP_URL}${details.backdrop_path}`
                : details.poster_path
                    ? `${POSTER_URL}${details.poster_path}`
                    : PLACEHOLDER_POSTER

        modalPoster.style.backgroundImage = `
            linear-gradient(
                to top,
                rgba(7, 9, 15, 0.92),
                rgba(7, 9, 15, 0.08)
            ),
            url("${poster}")
        `

        modalYear.textContent =
            date
                ? `RELEASED ${date.slice(0, 4)}`
                : "RELEASE DATE UNKNOWN"

        modalTitle.textContent =
            title

        modalGenre.textContent =
            genres

        modalRuntime.textContent =
            formatRuntime(details, type)

        modalScore.textContent =
            `★ ${score}`

        modalDescription.textContent =
            details.overview ||
            "No synopsis is available."

        if (type === "series") {
            const seasons =
                details.number_of_seasons ||
                "Unknown"

            const episodes =
                details.number_of_episodes ||
                "Unknown"

            const status =
                details.status ||
                "Status unknown"

            modalExtra.textContent =
                `${seasons} season(s) · ` +
                `${episodes} episode(s) · ` +
                status
        } else {
            modalExtra.textContent =
                details.tagline ||
                details.status ||
                "Additional information unavailable."
        }

        modalStars.innerHTML =
            createModalStars(id, type)
    } catch (error) {
        console.error(error)

        modalTitle.textContent =
            "Details could not be loaded"

        modalDescription.textContent =
            "Please close this window and try again."

        modalGenre.textContent = ""
        modalRuntime.textContent = ""
        modalScore.textContent = "—"
        modalExtra.textContent = ""
        modalStars.innerHTML = ""
    }
}


function closeTitleModal() {
    movieModal.classList.add("hidden")
    document.body.classList.remove("modal-open")

    state.selectedTitle = null
}


// ======================================================
// RATINGS
// ======================================================

function rateTitle(
    id,
    type,
    rating
) {
    const ratingKey =
        getRatingKey(id, type)

    state.ratings[ratingKey] =
        rating

    saveRatings()
    updateStats()

    modalStars.innerHTML =
        createModalStars(id, type)

    renderTitles(state.titles)
}


// ======================================================
// TRENDING TITLES
// ======================================================

async function loadTrending() {
    statusMessage.textContent =
        "Loading trending titles..."

    try {
        const data =
            await getTrending()

        let results =
            filterValidResults(
                data.results || []
            )

        results =
            applyTypeFilter(results)

        results =
            applyGenreFilter(results)

        results =
            results.slice(0, 20)

        renderTitles(results)
        updateFeatured(results[0])

        statusMessage.textContent =
            `${results.length} trending titles loaded`
    } catch (error) {
        console.error(error)

        statusMessage.textContent =
            "Trending titles could not be loaded."

        renderTitles([])
        updateFeatured(null)
    }
}


// ======================================================
// SEARCH
// ======================================================

async function performSearch() {
    const query =
        searchInput.value.trim()

    if (!query) {
        await loadTrending()
        return
    }

    statusMessage.textContent =
        `Searching for “${query}”...`

    try {
        const data =
            await searchTMDB(
                query,
                state.selectedType
            )

        let results =
            filterValidResults(
                data.results || []
            )

        results =
            applyGenreFilter(results)

        results =
            results.slice(0, 20)

        renderTitles(results)
        updateFeatured(results[0])

        statusMessage.textContent =
            results.length
                ? `${results.length} results found`
                : "No matching titles found."
    } catch (error) {
        console.error(error)

        statusMessage.textContent =
            "Search failed. Please try again."

        renderTitles([])
        updateFeatured(null)
    }
}


// ======================================================
// SEARCH EVENTS
// ======================================================

searchButton.addEventListener(
    "click",
    performSearch
)


searchInput.addEventListener(
    "keydown",
    event => {
        if (event.key === "Enter") {
            clearTimeout(searchTimer)
            performSearch()
        }
    }
)


searchInput.addEventListener(
    "input",
    () => {
        clearTimeout(searchTimer)

        searchTimer =
            setTimeout(
                performSearch,
                500
            )
    }
)


// ======================================================
// MOVIE / TV / BOTH FILTER
// ======================================================

if (typeToggle) {
    typeToggle.addEventListener(
        "click",
        event => {
            const button =
                event.target.closest(
                    "[data-type]"
                )

            if (!button) {
                return
            }

            state.selectedType =
                button.dataset.type

            document
                .querySelectorAll(
                    ".type-button"
                )
                .forEach(typeButton => {
                    typeButton.classList.toggle(
                        "active",
                        typeButton === button
                    )
                })

            if (searchInput.value.trim()) {
                performSearch()
            } else {
                loadTrending()
            }
        }
    )
}


// ======================================================
// GENRE FILTER
// ======================================================

if (filterRow) {
    filterRow.addEventListener(
        "click",
        event => {
            const button =
                event.target.closest(
                    "[data-genre]"
                )

            if (!button) {
                return
            }

            state.selectedGenre =
                button.dataset.genre

            document
                .querySelectorAll(
                    ".filter-button"
                )
                .forEach(filterButton => {
                    filterButton.classList.toggle(
                        "active",
                        filterButton === button
                    )
                })

            if (searchInput.value.trim()) {
                performSearch()
            } else {
                loadTrending()
            }
        }
    )
}


// ======================================================
// CARD, FEATURED FILM, MODAL AND RATING CLICKS
// ======================================================

document.addEventListener(
    "click",
    event => {
        const detailsButton =
            event.target.closest(
                "[data-details-id]"
            )

        if (detailsButton) {
            openTitleModal(
                Number(
                    detailsButton.dataset
                        .detailsId
                ),
                detailsButton.dataset
                    .detailsType
            )

            return
        }

        const ratingButton =
            event.target.closest(
                "[data-modal-rating]"
            )

        if (ratingButton) {
            rateTitle(
                Number(
                    ratingButton.dataset
                        .ratingId
                ),
                ratingButton.dataset
                    .ratingType,
                Number(
                    ratingButton.dataset
                        .modalRating
                )
            )

            return
        }

        const closeButton =
            event.target.closest(
                "[data-close-modal]"
            )

        if (closeButton) {
            closeTitleModal()
        }
    }
)


// ======================================================
// ESCAPE KEY CLOSES MODAL
// ======================================================

document.addEventListener(
    "keydown",
    event => {
        if (
            event.key === "Escape" &&
            !movieModal.classList.contains(
                "hidden"
            )
        ) {
            closeTitleModal()
        }
    }
)


// ======================================================
// START APP
// ======================================================

updateStats()
loadTrending()