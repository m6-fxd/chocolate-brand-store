import { createClient } from "@supabase/supabase-js";

const url = "https://mehlxtwjaelgoxvgcaqe.supabase.co";
const publishableKey = "sb_publishable_S3BaAG4lL6Plu093VwSgeA_VV6PMv3-";

export const supabase = createClient(url, publishableKey);
