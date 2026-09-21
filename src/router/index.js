import { createRouter, createWebHistory } from 'vue-router'
import index from '../page/index.vue'
import test from '../page/test.vue'
import testTuto from '../page/test.vue'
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
            component: test
        },
        {
            path: '/scoreboard',
            alias: ['/Scorboard', '/scorboard', '/Scoreboard'],
            component: Scoreboard
        }
    ]
})

export default router