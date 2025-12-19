// src/supabaseClient.js
import { createClient } from '@supabase/supabase-js'

const supabaseUrl = 'https://otmiabixzsunoryyfkap.supabase.co' // ใส่ URL ของคุณที่นี่
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im90bWlhYml4enN1bm9yeXlma2FwIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjYwMTg0MjcsImV4cCI6MjA4MTU5NDQyN30.rI5YWBGMcrkSEVbFqEdidjSauI15mfgg-dRfh0DuRMU'    // ใส่ Key ของคุณที่นี่

export const supabase = createClient(supabaseUrl, supabaseKey)