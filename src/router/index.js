import { createRouter, createWebHistory } from 'vue-router'
import index from '../page/index.vue'
import Gameplay from '../page/gameplay.vue'
import Scoreboard from '../page/Scoreboard.vue'

const router = createRouter({
    history: createWebHistory(),
    routes: [
        {
            path: '/',
            component: index
        },
        {
            path: '/test',
            alias: ['/Test', '/testTuto'],
            component: Gameplay
        },
        {
            path: '/scoreboard',
            alias: ['/Scorboard', '/scorboard', '/Scoreboard'],
            component: Scoreboard
        }
    ]
})

export default router