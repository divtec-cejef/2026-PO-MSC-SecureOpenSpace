import { createRouter, createWebHistory } from 'vue-router'
import index from '../page/index.vue'
import Gameplay from '../page/gameplay.vue'

const router = createRouter({
    history: createWebHistory(import.meta.env.BASE_URL),
    routes: [
        {
            path: '/',
            component: index
        },
        {
            path: '/gameplay',
            alias: ['/Gameplay', '/gamePlay', '/GAMEPLAY', '/gamplay', '/GAMPLAY'],
            component: Gameplay
        },
    ]
})

export default router
