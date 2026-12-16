# Manual AI generation pilot

Default disabled. Configure backend local environment with CONTENT_NOTIFICATION_AI_ENABLED=True, OPENAI_API_KEY and CONTENT_NOTIFICATION_AI_MODEL (a model available to your API project supporting JSON object responses). Do not commit credentials. API billing is separate from ChatGPT subscriptions.

Run python manage.py generate_notification_ai --id 23 --category jobs (choose the actual notice category). One request, no automatic retries, 24,000 source text characters, maximum 3,500 completion tokens, 45 second socket timeout. Only public official PDF evidence is sent to the fixed OpenAI API endpoint. Review provider data handling and billing before enabling.

The output is a review package, not a saved draft. Exact quotes are checked against the cited extracted pages; this cannot establish factual entailment or translation accuracy. Review all content, source and category manually. Category-specific structured data and import validation remain separate steps. Never import the review wrapper directly. No scheduler or deployment activation.
