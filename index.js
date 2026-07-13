const TMDB_TOKEN = "eyJhbGciOiJIUzI1NiJ9.eyJhdWQiOiIzYmUxZjZlYWMzYTU0NjYwM2FmODkyZGE0ODhiY2FhMSIsIm5iZiI6MTc4Mzk2NjAwNS42NzcsInN1YiI6IjZhNTUyOTM1NGY4NGE3OGQyNDk2NzM5YiIsInNjb3BlcyI6WyJhcGlfcmVhZCJdLCJ2ZXJzaW9uIjoxfQ.oY-JjvlznGoVxaV-Eg_sd4sNAm9mWL__4IM5nk0EJVI"

const TMDB_API_URL = "https://api.themoviedb.org/3"
const TMDB_IMAGE_URL = "https://image.tmdb.org/t/p/w500"

const defaultMovieTitles = [
    "Dune",
    "The Batman",
    "Parasite",
    "Everything Everywhere All at Once",
    "Dune: Part Two",
    "Oppenheimer",
    "Spider-Man: Across the Spider-Verse",
    "Top Gun: Maverick",
    "Poor Things",
    "Past Lives",
    "The Substance",
    "Nope"
]

const placeholderPoster =
    "https://placehold.co/500x750/181e2a/f5f7fb?text=No+Poster"

const savedData =
    JSON.parse(localStorage.getItem("cineVaultData")) || {
        ratings: {},
        watchlist: [],
        favorites: []
    }

const state = {
    movies: [],

    ratings: savedData.ratings || {},

    watchlist: new Map(
        (savedData.watchlist || []).map(movie => [
            movie.id,
            movie
        ])
    ),

    favorites: new Map(
        (savedData.favorites || []).map(movie => [
            movie.id,
            movie
        ])
    ),

    activeGenre: "All",
    selectedType: "both",
    selectedMovieId: null
}
let searchTimer

const movieGrid =
    document.getElementById("movie-grid")

const watchlistGrid =
    document.getElementById("watchlist-grid")

const favoritesGrid =
    document.getElementById("favorites-grid")

const searchInput =
    document.getElementById("search-input")

const searchButton =
    document.getElementById("search-button")

const filterRow =
    document.getElementById("filter-row")
const typeToggle =
    document.getElementById("type-toggle")

const statusMessage =
    document.getElementById("status-message")

const movieTotal =
    document.getElementById("movie-total")

const ratedTotal =
    document.getElementById("rated-total")

const watchlistTotal =
    document.getElementById("watchlist-total")

const watchlistCount =
    document.getElementById("watchlist-count")

const favoritesCount =
    document.getElementById("favorites-count")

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

function saveState() {
    localStorage.setItem(
        "cineVaultData",
        JSON.stringify({
            ratings: state.ratings,
            watchlist: [...state.watchlist.values()],
            favorites: [...state.favorites.values()]
        })
    )
}

function normalizeMovie(movie) {
    return {
        id: movie.imdbID,

        title: movie.Title || "Unknown title",

        year: movie.Year || "Unknown",
        type:
            movie.Type === "series"
                ? "TV Series"
                : "Movie",

        genre:
            movie.Genre && movie.Genre !== "N/A"
                ? movie.Genre
                : "Unknown",

        runtime:
            movie.Runtime && movie.Runtime !== "N/A"
                ? movie.Runtime
                : "Unknown runtime",

        score:
            movie.imdbRating &&
                movie.imdbRating !== "N/A"
                ? movie.imdbRating
                : "—",

        poster:
            movie.Poster &&
                movie.Poster !== "N/A"
                ? movie.Poster
                : placeholderPoster,

        description:
            movie.Plot &&
                movie.Plot !== "N/A"
                ? movie.Plot
                : "No description is available.",

        director:
            movie.Director &&
                movie.Director !== "N/A"
                ? movie.Director
                : "Unknown",

        actors:
            movie.Actors &&
                movie.Actors !== "N/A"
                ? movie.Actors
                : "Unknown",

        rated:
            movie.Rated &&
                movie.Rated !== "N/A"
                ? movie.Rated
                : "Not rated"
    }
}

async function requestOmdb(url) {
    const response = await fetch(url)

    if (!response.ok) {
        throw new Error(
            `OMDb request failed with status ${response.status}`
        )
    }

    const data = await response.json()

    if (data.Response === "False") {
        throw new Error(
            data.Error || "OMDb returned an unknown error."
        )
    }

    return data
}

async function requestMovieByTitle(title) {
    const url =
        `${API_URL}?apikey=${API_KEY}` +
        `&t=${encodeURIComponent(title)}` +
        `&type=movie&plot=full`

    const data = await requestOmdb(url)

    return normalizeMovie(data)
}

async function requestMovieById(imdbID) {
    const url =
        `${API_URL}?apikey=${API_KEY}` +
        `&i=${encodeURIComponent(imdbID)}` +
        `&plot=full`

    const data = await requestOmdb(url)

    return normalizeMovie(data)
}

async function loadDefaultMovies() {
    statusMessage.textContent =
        "Loading movies from OMDb..."

    movieGrid.innerHTML = createLoadingMessage()

    state.movies = []

    try {
        for (const title of defaultMovieTitles) {
            try {
                const movie =
                    await requestMovieByTitle(title)

                state.movies.push(movie)

                renderAll()

                if (state.movies.length === 1) {
                    updateFeaturedMovie()
                }
            } catch (movieError) {
                console.warn(
                    `Could not load ${title}:`,
                    movieError.message
                )
            }
        }

        if (state.movies.length === 0) {
            throw new Error(
                "No default movies could be loaded."
            )
        }

        statusMessage.textContent =
            `${state.movies.length} movies loaded`

        renderAll()
        updateFeaturedMovie()
    } catch (error) {
        console.error("OMDb loading error:", error)

        statusMessage.textContent =
            `Movies could not be loaded: ${error.message}`

        movieGrid.innerHTML = `
            <div class="empty-state">
                <strong>Movie loading failed.</strong>

                <span>
                    Check your OMDb API key and refresh the page.
                </span>
            </div>
        `

        setFeaturedError()
    }
}

async function searchMovies() {
    const searchTerm =
        searchInput.value.trim()

    if (!searchTerm) {
        state.activeGenre = "All"

        resetFilterButtons()
        await loadDefaultMovies()

        return
    }

    statusMessage.textContent = "Searching..."
    movieGrid.innerHTML = createLoadingMessage()

    try {
        let searchUrl =
            `${API_URL}?apikey=${API_KEY}` +
            `&s=${encodeURIComponent(searchTerm)}` +
            `&page=1`

        if (state.selectedType !== "both") {
            searchUrl += `&type=${state.selectedType}`
        }
        const searchData =
            await requestOmdb(searchUrl)

        const searchResults = (searchData.Search || [])
            .filter(item => {
                if (state.selectedType === "movie") {
                    return item.Type === "movie"
                }

                if (state.selectedType === "series") {
                    return item.Type === "series"
                }

                return (
                    item.Type === "movie" ||
                    item.Type === "series"
                )
            })
            .slice(0, 10)


        const detailedMovies = []

        for (const movie of searchResults) {
            try {
                const details =
                    await requestMovieById(
                        movie.imdbID
                    )

                detailedMovies.push(details)
            } catch (detailsError) {
                console.warn(
                    `Could not load ${movie.Title}:`,
                    detailsError.message
                )
            }
        }

        state.movies = detailedMovies
        state.activeGenre = "All"

        resetFilterButtons()

        statusMessage.textContent =
            `${searchData.totalResults} results found`

        renderAll()
        updateFeaturedMovie()
    } catch (error) {
        console.error("OMDb search error:", error)

        state.movies = []

        statusMessage.textContent =
            `Search failed: ${error.message}`

        renderAll()
    }
}

function createLoadingMessage() {
    return `
        <div class="empty-state">
            <strong>Loading movies...</strong>
            <span>Please wait a moment.</span>
        </div>
    `
}

function setFeaturedError() {
    featuredImage.removeAttribute("src")
    featuredCaption.textContent = "UNAVAILABLE"
    featuredTitle.textContent = "Movies could not load"
    featuredMeta.textContent = "Check your API key"
    featuredScore.textContent = "—"
}

function createStars(movieId) {
    const rating =
        Number(state.ratings[movieId] || 0)

    return `
        <div class="stars">
            ${[1, 2, 3, 4, 5]
            .map(
                star => `
                        <button
                            class="star-button ${star <= rating
                        ? "active"
                        : ""
                    }"
                            type="button"
                            data-rate-id="${movieId}"
                            data-rating="${star}"
                            aria-label="Rate ${star} stars"
                        >
                            ★
                        </button>
                    `
            )
            .join("")}
        </div>
    `
}

function createMovieCard(movie) {
    const card =
        document.createElement("article")

    card.className = "movie-card"

    const isFavorite =
        state.favorites.has(movie.id)

    const isInWatchlist =
        state.watchlist.has(movie.id)

    const primaryGenre =
        movie.genre
            ? movie.genre.split(",")[0].trim()
            : "Unknown"

    card.innerHTML = `
        <div
            class="poster"
            data-details-id="${movie.id}"
        >
            <img
                src="${movie.poster}"
                alt="${movie.title} poster"
                loading="lazy"
                onerror="
                    this.onerror = null;
                    this.src = '${placeholderPoster}';
                "
            >

            <div class="poster-overlay"></div>

            <span class="score-pill">
                ★ ${movie.score}
            </span>

            <span class="poster-title">
                ${movie.title}
            </span>
        </div>

        <div class="movie-info">
            <div class="movie-title-row">
                <h3>${movie.title}</h3>

                <button
                    class="favorite-button ${isFavorite
            ? "active"
            : ""
        }"
                    type="button"
                    data-favorite-id="${movie.id}"
                    aria-label="Toggle favorite"
                >
                    ♥
                </button>
            </div>

            <div class="movie-meta">
    <span>${movie.year} · ${movie.type}</span>
    <span>${primaryGenre}</span>
</div>

            <div class="card-actions">
                ${createStars(movie.id)}

                <button
                    class="watchlist-button ${isInWatchlist
            ? "active"
            : ""
        }"
                    type="button"
                    data-watchlist-id="${movie.id}"
                    aria-label="Toggle watchlist"
                >
                    ${isInWatchlist ? "✓" : "+"}
                </button>
            </div>
        </div>
    `

    return card
}

function renderMovieList(
    container,
    movies,
    emptyTitle,
    emptyText
) {
    container.innerHTML = ""

    if (!movies.length) {
        container.innerHTML = `
            <div class="empty-state">
                <strong>${emptyTitle}</strong>
                <span>${emptyText}</span>
            </div>
        `

        return
    }

    movies.forEach(movie => {
        container.appendChild(
            createMovieCard(movie)
        )
    })
}

function getFilteredMovies() {
    if (state.activeGenre === "All") {
        return state.movies
    }

    return state.movies.filter(movie =>
        movie.genre
            .toLowerCase()
            .includes(
                state.activeGenre.toLowerCase()
            )
    )
}

function formatMovieCount(count) {
    return `${count} ${count === 1 ? "movie" : "movies"
        }`
}

function renderAll() {
    renderMovieList(
        movieGrid,
        getFilteredMovies(),
        "No matching movies found.",
        "Try another search or genre."
    )

    renderMovieList(
        watchlistGrid,
        [...state.watchlist.values()],
        "Your watchlist is empty.",
        "Use the plus button to save a movie."
    )

    renderMovieList(
        favoritesGrid,
        [...state.favorites.values()],
        "You have no favorites yet.",
        "Use the heart button to add one."
    )

    const ratedMovies =
        Object.values(state.ratings).filter(
            rating => Number(rating) > 0
        ).length

    movieTotal.textContent =
        state.movies.length

    ratedTotal.textContent =
        ratedMovies

    watchlistTotal.textContent =
        state.watchlist.size

    watchlistCount.textContent =
        formatMovieCount(
            state.watchlist.size
        )

    favoritesCount.textContent =
        formatMovieCount(
            state.favorites.size
        )
}

function updateFeaturedMovie() {
    const movie = state.movies[0]

    if (!movie) {
        return
    }

    featuredImage.src = movie.poster
    featuredImage.alt =
        `${movie.title} poster`

    featuredImage.onerror = () => {
        featuredImage.onerror = null
        featuredImage.src = placeholderPoster
    }

    featuredCaption.textContent =
        movie.title.toUpperCase()

    featuredTitle.textContent =
        movie.title

    featuredMeta.textContent =
        `${movie.year} · ${movie.genre}`

    featuredScore.textContent =
        movie.score
}

function findMovie(movieId) {
    return (
        state.movies.find(
            movie => movie.id === movieId
        ) ||
        state.watchlist.get(movieId) ||
        state.favorites.get(movieId)
    )
}

function rateMovie(movieId, rating) {
    state.ratings[movieId] = rating

    saveState()
    renderAll()

    if (state.selectedMovieId === movieId) {
        renderModalStars(movieId)
    }
}

function toggleWatchlist(movieId) {
    const movie = findMovie(movieId)

    if (!movie) {
        return
    }

    if (state.watchlist.has(movieId)) {
        state.watchlist.delete(movieId)
    } else {
        state.watchlist.set(movieId, movie)
    }

    saveState()
    renderAll()
}

function toggleFavorite(movieId) {
    const movie = findMovie(movieId)

    if (!movie) {
        return
    }

    if (state.favorites.has(movieId)) {
        state.favorites.delete(movieId)
    } else {
        state.favorites.set(movieId, movie)
    }

    saveState()
    renderAll()
}

function renderModalStars(movieId) {
    modalStars.innerHTML =
        createStars(movieId)
}

function openMovieModal(movieId) {
    const movie = findMovie(movieId)

    if (!movie) {
        return
    }

    state.selectedMovieId = movieId

    modalPoster.style.backgroundImage = `
        linear-gradient(
            to top,
            rgba(7, 9, 15, 0.88),
            rgba(7, 9, 15, 0.03)
        ),
        url("${movie.poster}")
    `

    modalYear.textContent =
        `RELEASED ${movie.year}`

    modalTitle.textContent =
        movie.title

    modalGenre.textContent =
        movie.genre

    modalRuntime.textContent =
        movie.runtime

    modalScore.textContent =
        `★ ${movie.score}`

    modalDescription.textContent =
        movie.description

    modalExtra.textContent =
        `Director: ${movie.director} · ` +
        `Cast: ${movie.actors} · ` +
        `Rated: ${movie.rated}`

    renderModalStars(movieId)

    movieModal.classList.remove("hidden")
    document.body.classList.add("modal-open")
}

function closeMovieModal() {
    movieModal.classList.add("hidden")
    document.body.classList.remove("modal-open")

    state.selectedMovieId = null
}

function resetFilterButtons() {
    document
        .querySelectorAll(".filter-button")
        .forEach(button => {
            button.classList.toggle(
                "active",
                button.dataset.genre === "All"
            )
        })
}

searchButton.addEventListener(
    "click",
    searchMovies
)
searchInput.addEventListener("input", () => {
    clearTimeout(searchTimer)

    const searchTerm =
        searchInput.value.trim().toLowerCase()

    searchTimer = setTimeout(() => {
        if (searchTerm.length === 0) {
            loadDefaultMovies()
            return
        }

        if (searchTerm.length < 3) {
            const localMatches = state.movies.filter(movie =>
                movie.title
                    .toLowerCase()
                    .includes(searchTerm)
            )

            renderMovieList(
                movieGrid,
                localMatches,
                "Keep typing to find a movie.",
                "OMDb searches the full database after three letters."
            )

            statusMessage.textContent =
                localMatches.length
                    ? `${localMatches.length} local matches`
                    : "Keep typing to search the full movie database..."

            return
        }

        searchMovies()
    }, 400)
})
searchInput.addEventListener(
    "keydown",
    event => {
        if (event.key === "Enter") {
            searchMovies()
        }
    }
)

typeToggle.addEventListener("click", event => {
    const button =
        event.target.closest("[data-type]")

    if (!button) {
        return
    }

    state.selectedType =
        button.dataset.type

    document
        .querySelectorAll(".type-button")
        .forEach(typeButton => {
            typeButton.classList.toggle(
                "active",
                typeButton === button
            )
        })

    if (searchInput.value.trim()) {
        searchMovies()
    }
})
filterRow.addEventListener(
    "click",
    event => {
        const button =
            event.target.closest("[data-genre]")

        if (!button) {
            return
        }

        state.activeGenre =
            button.dataset.genre

        document
            .querySelectorAll(".filter-button")
            .forEach(filterButton => {
                filterButton.classList.toggle(
                    "active",
                    filterButton === button
                )
            })

        renderAll()
    }
)

document.addEventListener(
    "click",
    event => {
        const ratingButton =
            event.target.closest(
                "[data-rate-id]"
            )

        if (ratingButton) {
            rateMovie(
                ratingButton.dataset.rateId,
                Number(
                    ratingButton.dataset.rating
                )
            )

            return
        }

        const watchlistButton =
            event.target.closest(
                "[data-watchlist-id]"
            )

        if (watchlistButton) {
            toggleWatchlist(
                watchlistButton.dataset.watchlistId
            )

            return
        }

        const favoriteButton =
            event.target.closest(
                "[data-favorite-id]"
            )

        if (favoriteButton) {
            toggleFavorite(
                favoriteButton.dataset.favoriteId
            )

            return
        }

        const poster =
            event.target.closest(
                "[data-details-id]"
            )

        if (poster) {
            openMovieModal(
                poster.dataset.detailsId
            )

            return
        }

        if (
            event.target.closest(
                "[data-close-modal]"
            )
        ) {
            closeMovieModal()
        }
    }
)

document.addEventListener(
    "keydown",
    event => {
        if (event.key === "Escape") {
            closeMovieModal()
        }
    }
)

renderAll()
loadDefaultMovies()