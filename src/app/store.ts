import { combineReducers, configureStore } from '@reduxjs/toolkit'
import { FLUSH, PAUSE, PERSIST, PURGE, REGISTER, REHYDRATE, persistReducer, persistStore } from 'redux-persist'
import { snackbarReducer } from '../shared/ui/snackbar'
import { cacheReducer } from '../shared/api/cache'

const storage = {
  async getItem(key: string) {
    try { return localStorage.getItem(key) }
    catch (error) { console.error('Unable to read the RoyalPrep cache.', error); throw error }
  },
  async setItem(key: string, value: string) { localStorage.setItem(key, value) },
  async removeItem(key: string) { localStorage.removeItem(key) },
}

const reducer = persistReducer({
  key: 'royalprep',
  version: 1,
  storage,
  whitelist: ['cache'],
  writeFailHandler: (error: Error) => console.error('Unable to persist the RoyalPrep cache.', error),
}, combineReducers({ snackbar: snackbarReducer, cache: cacheReducer }))

export const store = configureStore({
  reducer,
  middleware: getDefaultMiddleware => getDefaultMiddleware({
    serializableCheck: { ignoredActions: [FLUSH, REHYDRATE, PAUSE, PERSIST, PURGE, REGISTER] },
  }),
})
export const persistor = persistStore(store)
