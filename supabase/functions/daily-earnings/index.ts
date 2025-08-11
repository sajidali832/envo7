
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const planDetails: { [key: string]: { dailyReturn: number } } = {
  '0': { dailyReturn: 20 },   // Free Plan
  '1': { dailyReturn: 120 },  // Starter Plan
  '2': { dailyReturn: 260 },  // Advanced Plan
  '3': { dailyReturn: 560 },  // Pro Plan
};

// This function is triggered by a cron schedule.
Deno.serve(async (req) => {
  console.log("Daily earnings function triggered by cron schedule.");
  try {
    // Create a Supabase client with the service role key
    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    );

    // 1. Fetch all active user profiles with their plan
    const { data: profiles, error: profilesError } = await supabaseAdmin
      .from('profiles')
      .select('id, balance, daily_earnings, selected_plan')
      .eq('status', 'active');

    if (profilesError) {
      console.error('Error fetching profiles:', profilesError);
      throw profilesError;
    }

    console.log(`Found ${profiles.length} active users to process.`);

    if (!profiles || profiles.length === 0) {
      return new Response(JSON.stringify({ message: 'No active users to process.' }), {
        headers: { 'Content-Type': 'application/json' },
        status: 200,
      });
    }

    const profileUpdates: any[] = [];
    
    // 2. Prepare updates for each user
    for (const profile of profiles) {
      const plan = planDetails[profile.selected_plan];
      if (!plan) {
        console.warn(`No plan details found for plan ID ${profile.selected_plan} on user ${profile.id}. Skipping.`);
        continue;
      }
      
      const dailyReturn = plan.dailyReturn;
      const newBalance = (profile.balance || 0) + dailyReturn;
      const newDailyEarnings = (profile.daily_earnings || 0) + dailyReturn;

      profileUpdates.push({
        id: profile.id,
        balance: newBalance,
        daily_earnings: newDailyEarnings,
      });
    }

    if (profileUpdates.length === 0) {
      console.log("No users with valid plans found. No updates to perform.");
      return new Response(JSON.stringify({ message: 'No valid user plans to update.' }), {
        headers: { 'Content-Type': 'application/json' },
        status: 200,
      });
    }
    
    // 3. Bulk update the profiles table
    // Using upsert is a safe way to update multiple rows.
    const { error: updateError } = await supabaseAdmin
      .from('profiles')
      .upsert(profileUpdates, { onConflict: 'id' });

    if (updateError) {
      console.error('Error updating profiles:', updateError);
      throw updateError;
    }
    
    const successMessage = `Successfully processed daily earnings for ${profileUpdates.length} users.`;
    console.log(successMessage);
    return new Response(JSON.stringify({ message: successMessage }), {
      headers: { 'Content-Type': 'application/json' },
      status: 200,
    });

  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'An unknown error occurred.';
    console.error('Error in daily earnings function:', errorMessage);
    return new Response(JSON.stringify({ error: errorMessage }), {
      headers: { 'Content-Type': 'application/json' },
      status: 500,
    });
  }
});
