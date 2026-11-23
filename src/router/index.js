import { createRouter, createWebHashHistory } from 'vue-router'
import index from '../page/index.vue'
import gameplay from '../page/gameplay.vue'

const router = createRouter({
    history: createWebHashHistory(import.meta.env.BASE_URL),
    routes: [
        {
            path: '/',
            component: index
        },
        {
            path: '/gameplay',
            alias: ['/Gameplay', '/gamePlay', '/GAMEPLAY', '/gamplay', '/GAMPLAY', '/GamePlay', '/GamPlay'],
            component: gameplay
        },
    ]
})

export default router
