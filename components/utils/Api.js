import axios from "axios"
import * as SecureStore from "expo-secure-store"
import { API_BASE_URL } from "../config/apiConfig"

const apiClient = axios.create({
  baseURL: API_BASE_URL,
})

let isRefreshing = false
let failedQueue = []

const processQueue = (error, token = null) => {
  failedQueue.forEach(prom => {
    if (error) prom.reject(error)
    else prom.resolve(token)
  })
  failedQueue = []
}

apiClient.interceptors.request.use(async (config) => {
  const token = await SecureStore.getItemAsync("access_token")
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

apiClient.interceptors.response.use(
  response => response,
  async error => {
    const originalRequest = error.config

    if (
      error.response?.status === 401 &&
      error.response?.data?.detail === "TOKEN_EXPIRED" &&
      !originalRequest._retry
    ) {
      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject })
        }).then(token => {
          originalRequest.headers.Authorization = `Bearer ${token}`
          return apiClient(originalRequest)
        })
      }

      originalRequest._retry = true
      isRefreshing = true

      try {
        const uuid = await SecureStore.getItemAsync("user_uuid")

        const res = await axios.post(
          `${API_BASE_URL}/auth/refresh`,
          { uuid }
        )

        const newToken = res.data.access_token
        await SecureStore.setItemAsync("access_token", newToken)

        apiClient.defaults.headers.Authorization = `Bearer ${newToken}`
        processQueue(null, newToken)

        return apiClient(originalRequest)
      } catch (err) {
        processQueue(err, null)
        throw err
      } finally {
        isRefreshing = false
      }
    }

    return Promise.reject(error)
  }
)

export default apiClient
