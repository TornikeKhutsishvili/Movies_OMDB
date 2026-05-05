const BASE_URL = import.meta.env.VITE_APP_BASE_URL
const API_KEY = import.meta.env.VITE_APP_API_KEY

const searchInput = document.querySelector("#searchInput")
const searchButton = document.querySelector("#searchBtn")
const paginationContainer = document.querySelector("#pagination")
const moviesContainer = document.querySelector("#moviesContainer")

const DEFAULT_QUERY = "marvel";
const MAX_RESULTS = 54
const HALF_DAY = 1000 * 60 * 60 * 12
const ITEMS_PER_PAGE = 10

let moviesCache = []
let currentMovies = []
let currentPage = 1



// ===================== INIT =====================

init()

// ===================== INIT =====================
async function init() {
  const lastUpdate = Number(localStorage.getItem("movies_last_update")) || 0
  const now = Date.now()

  const configChanged = isConfigChanged()

  if (configChanged) {
    localStorage.removeItem("movies")
    localStorage.removeItem("movies_last_update")
    localStorage.removeItem("current_page")
  }

  if (!lastUpdate || now - lastUpdate > HALF_DAY || configChanged) {
    moviesCache = await fetchAndCacheMovies(DEFAULT_QUERY)

    localStorage.setItem("movies_last_update", now.toString())
    localStorage.setItem("max_fetch_result", MAX_RESULTS.toString())
  } else {
    try {
      moviesCache = JSON.parse(localStorage.getItem("movies")) || []
    } catch {
      moviesCache = []
    }
  }

  currentMovies = moviesCache

  // restore page
  const savedPage = Number(localStorage.getItem("current_page")) || 1
  currentPage = savedPage

  updateView()
}



// ===================== CONFIG =====================
function isConfigChanged() {
  const stored = Number(localStorage.getItem("max_fetch_result")) || 0
  return stored !== MAX_RESULTS
}



// ===================== FETCH =====================
async function fetchAndCacheMovies(query) {
  let allMovies = []
  let page = 1

  try {
    while (allMovies.length < MAX_RESULTS) {
      const res = await fetch(`${BASE_URL}/?apikey=${API_KEY}&s=${query}&page=${page}`)
      const data = await res.json()

      if (data.Response === "False") break

      allMovies = [...allMovies, ...data.Search]
      page++
    }

    const limited = allMovies.slice(0, MAX_RESULTS)
    localStorage.setItem("movies", JSON.stringify(limited))

    return limited

  } catch (error) {
    console.error(error)
    return []
  }
}



// ===================== SEARCH =====================
function searchMovies() {
  const query = searchInput.value.trim().toLowerCase()

  if (!query) currentMovies = moviesCache
  else currentMovies = moviesCache.filter(movie => movie.Title.toLowerCase().includes(query))

  currentPage = 1
  updateView()
}



// ===================== PAGINATION =====================
function paginate(movies, page) {
  const start = (page - 1) * ITEMS_PER_PAGE
  return movies.slice(start, start + ITEMS_PER_PAGE)
}

// Render Pagination
function renderPagination(movies) {
  paginationContainer.innerHTML = ""

  const totalPages = Math.ceil(movies.length / ITEMS_PER_PAGE)

  if (totalPages <= 1) return

  for (let i = 1; i <= totalPages; i++) {
    const btn = document.createElement("button")
    btn.textContent = i

    btn.style.background = "#ff3d00"
    btn.style.color = "#fff"
    btn.style.margin = "0 4px"

    if (i === currentPage) {
      btn.style.background = "#aa2800"
      btn.style.fontWeight = "bold"
    }

    btn.addEventListener("click", () => {
      currentPage = i
      updateView()
    })

    paginationContainer.append(btn)
  }
}



// ===================== VIEW =====================
function updateView() {
  const totalPages = Math.max(1, Math.ceil(currentMovies.length / ITEMS_PER_PAGE))

  // save current page
  localStorage.setItem("current_page", currentPage.toString())

  const paginated = paginate(currentMovies, currentPage)
  displayMovies(paginated)
  renderPagination(currentMovies)
}



// ===================== RENDER =====================
function displayMovies(movies) {
  moviesContainer.innerHTML = ""

  if (!movies.length) {
    moviesContainer.innerHTML = "<p>No movies found</p>"
    return
  }

  movies.forEach(movie => {
    const div = document.createElement("div")
    div.classList.add("movie")

    div.innerHTML = `
      <img src="${movie.Poster !== "N/A" ? movie.Poster : ""}" />
      <h3>${movie.Title}</h3>
      <p>${movie.Year}</p>
    `

    moviesContainer.append(div)
  })
}



// ===================== EVENTS =====================
if (
  searchInput instanceof HTMLInputElement &&
  searchButton instanceof HTMLButtonElement &&
  moviesContainer instanceof HTMLDivElement
) {
  searchButton.addEventListener("click", searchMovies)

  searchInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") searchMovies()
  })
}
