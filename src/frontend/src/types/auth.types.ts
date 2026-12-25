/** Khớp record TokenResponse của backend (bfn-api/auth/TokenResponse.java). */
export type TokenResponse = {
  accessToken: string
  tokenType: 'Bearer'
  /** Số giây access token còn sống, tính từ lúc backend phát. */
  expiresIn: number
  refreshToken: string
  refreshExpiresIn: number
}

/** GET /api/me trả object trần (không bọc ApiResponse). */
export type Me = { userId: string; email: string; role: 'USER' | 'ADMIN' }
