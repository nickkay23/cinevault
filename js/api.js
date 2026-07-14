const ACCESS_TOKEN = "eyJhbGciOiJIUzI1NiJ9.eyJhdWQiOiIzYmUxZjZlYWMzYTU0NjYwM2FmODkyZGE0ODhiY2FhMSIsIm5iZiI6MTc4Mzk2NjAwNS42NzcsInN1YiI6IjZhNTUyOTM1NGY4NGE3OGQyNDk2NzM5YiIsInNjb3BlcyI6WyJhcGlfcmVhZCJdLCJ2ZXJzaW9uIjoxfQ.oY-JjvlznGoVxaV-Eg_sd4sNAm9mWL__4IM5nk0EJVI"

const BASE_URL = "https://api.themoviedb.org/3"

async function tmdb(endpoint) {
    const response = await fetch(`${BASE_URL}${endpoint}`, {
        headers: {
            Authorization: `Bearer ${ACCESS_TOKEN}`,
            accept: "application/json"
        }
    })

    if (!response.ok) {
        throw new Error(
            `TMDB request failed: ${response.status}`
        )
    }

    return response.json()
}

export async function getTrending() {
    return tmdb(
        "/trending/all/week?language=en-US"
    )
}

export async function searchTMDB(
    query,
    selectedType = "both"
) {
    const encodedQuery =
        encodeURIComponent(query)

    if (selectedType === "movie") {
        return tmdb(
            `/search/movie?query=${encodedQuery}` +
            `&include_adult=false` +
            `&language=en-US&page=1`
        )
    }

    if (selectedType === "series") {
        return tmdb(
            `/search/tv?query=${encodedQuery}` +
            `&include_adult=false` +
            `&language=en-US&page=1`
        )
    }

    return tmdb(
        `/search/multi?query=${encodedQuery}` +
        `&include_adult=false` +
        `&language=en-US&page=1`
    )
}

export async function getTitleDetails(id, type) {
    const endpointType =
        type === "series" ? "tv" : "movie"

    return tmdb(
        `/${endpointType}/${id}?language=en-US`
    )
}