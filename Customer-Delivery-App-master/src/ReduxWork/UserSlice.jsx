import { createSlice } from "@reduxjs/toolkit";

let initialState = {
    userData: {},
    isLogin: false,

}

let userSlice = createSlice({
    name: "user",
    initialState,
    reducers: {
        register: (state, action) => {
            state.userData = action.payload
            state.isLogin = true },
            
        login: (state, action) => {
            state.userData = action.payload
            state.isLogin = true
        },
        logout: (state) => {
            state.userData = {}
            state.isLogin = false
        }
    }
})

export let { register, login, logout } = userSlice.actions
export default userSlice.reducer