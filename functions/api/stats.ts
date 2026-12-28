import type { Env } from '../env'
import { stats } from '../../server/stats'

export const onRequestGet: PagesFunction<Env> = ({ env }) => stats(env.DB)
