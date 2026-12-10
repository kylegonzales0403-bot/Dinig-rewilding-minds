CREATE OR REPLACE FUNCTION public.management_feedback_summary()
RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE
  v_result jsonb;
  v_category_counts jsonb;
  v_theme_counts jsonb;
  v_feedback_total integer;
  v_open_total integer;
  v_resolved_total integer;
  v_overdue_total integer;
  v_response_count integer;
  v_average_response_hours numeric;
  v_response_within_target integer;
  v_weekly_goals_done integer;
  v_weekly_goals_total integer;
  v_invites_done integer;
  v_invites_total integer;
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND app_role = 'Management'
  ) THEN
    RAISE EXCEPTION 'Management role required' USING ERRCODE = '42501';
  END IF;

  SELECT
    count(*)::integer,
    count(*) FILTER (WHERE status <> 'Resolved')::integer,
    count(*) FILTER (WHERE status = 'Resolved')::integer,
    count(*) FILTER (
      WHERE status <> 'Resolved'
        AND created_at <= now() - interval '3 days'
    )::integer,
    count(*) FILTER (WHERE first_response_at IS NOT NULL)::integer,
    round(avg(extract(epoch FROM (first_response_at - created_at)) / 3600.0)::numeric, 1),
    count(*) FILTER (
      WHERE first_response_at IS NOT NULL
        AND first_response_at <= created_at + interval '48 hours'
    )::integer
  INTO v_feedback_total, v_open_total, v_resolved_total, v_overdue_total,
    v_response_count, v_average_response_hours, v_response_within_target
  FROM public.anonymous_feedback;

  SELECT coalesce(jsonb_object_agg(category, category_total), '{}'::jsonb)
  INTO v_category_counts
  FROM (
    SELECT category, count(*)::integer AS category_total
    FROM public.anonymous_feedback
    GROUP BY category
  ) counts;

  SELECT coalesce(jsonb_object_agg(theme, theme_total), '{}'::jsonb)
  INTO v_theme_counts
  FROM (
    SELECT CASE
      WHEN content ~* 'workload|overtime|deadline|burn|too many|heavy' THEN 'Workload & overtime'
      WHEN content ~* 'salary|pay|bonus|benefit|leave|allowance' THEN 'Pay & benefits'
      WHEN content ~* 'manager|supervisor|explain|communicat|announce|feedback' THEN 'Manager & communication'
      WHEN content ~* 'schedule|shift|wfh|remote|isolat|lonely' THEN 'Schedule & WFH'
      WHEN content ~* 'promot|growth|training|recogni|career|credit' THEN 'Growth & recognition'
      ELSE 'Other'
    END AS theme,
    count(*)::integer AS theme_total
    FROM public.anonymous_feedback
    WHERE category = 'Concern'
    GROUP BY 1
  ) themes;

  SELECT count(*) FILTER (WHERE done)::integer, count(*)::integer
  INTO v_weekly_goals_done, v_weekly_goals_total
  FROM public.weekly_goals;

  SELECT count(*) FILTER (WHERE status IN ('Accepted', 'Done'))::integer, count(*)::integer
  INTO v_invites_done, v_invites_total
  FROM public.lakad_invites;

  v_result := jsonb_build_object(
    'feedback_total', coalesce(v_feedback_total, 0),
    'open_total', coalesce(v_open_total, 0),
    'resolved_total', coalesce(v_resolved_total, 0),
    'overdue_total', coalesce(v_overdue_total, 0),
    'category_counts', coalesce(v_category_counts, '{}'::jsonb),
    'theme_counts', coalesce(v_theme_counts, '{}'::jsonb),
    'response_count', coalesce(v_response_count, 0),
    'average_response_hours', v_average_response_hours,
    'response_within_target', coalesce(v_response_within_target, 0),
    'weekly_goals_done', coalesce(v_weekly_goals_done, 0),
    'weekly_goals_total', coalesce(v_weekly_goals_total, 0),
    'invites_done', coalesce(v_invites_done, 0),
    'invites_total', coalesce(v_invites_total, 0)
  );
  RETURN v_result;
END;
$$;

REVOKE ALL ON FUNCTION public.management_feedback_summary() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.management_feedback_summary() TO authenticated;
