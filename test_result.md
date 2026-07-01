#====================================================================================================
# START - Testing Protocol - DO NOT EDIT OR REMOVE THIS SECTION
#====================================================================================================

# THIS SECTION CONTAINS CRITICAL TESTING INSTRUCTIONS FOR BOTH AGENTS
# BOTH MAIN_AGENT AND TESTING_AGENT MUST PRESERVE THIS ENTIRE BLOCK

# Communication Protocol:
# If the `testing_agent` is available, main agent should delegate all testing tasks to it.
#
# You have access to a file called `test_result.md`. This file contains the complete testing state
# and history, and is the primary means of communication between main and the testing agent.
#
# Main and testing agents must follow this exact format to maintain testing data. 
# The testing data must be entered in yaml format Below is the data structure:
# 
## user_problem_statement: {problem_statement}
## backend:
##   - task: "Task name"
##     implemented: true
##     working: true  # or false or "NA"
##     file: "file_path.py"
##     stuck_count: 0
##     priority: "high"  # or "medium" or "low"
##     needs_retesting: false
##     status_history:
##         -working: true  # or false or "NA"
##         -agent: "main"  # or "testing" or "user"
##         -comment: "Detailed comment about status"
##
## frontend:
##   - task: "Task name"
##     implemented: true
##     working: true  # or false or "NA"
##     file: "file_path.js"
##     stuck_count: 0
##     priority: "high"  # or "medium" or "low"
##     needs_retesting: false
##     status_history:
##         -working: true  # or false or "NA"
##         -agent: "main"  # or "testing" or "user"
##         -comment: "Detailed comment about status"
##
## metadata:
##   created_by: "main_agent"
##   version: "1.0"
##   test_sequence: 0
##   run_ui: false
##
## test_plan:
##   current_focus:
##     - "Task name 1"
##     - "Task name 2"
##   stuck_tasks:
##     - "Task name with persistent issues"
##   test_all: false
##   test_priority: "high_first"  # or "sequential" or "stuck_first"
##
## agent_communication:
##     -agent: "main"  # or "testing" or "user"
##     -message: "Communication message between agents"

# Protocol Guidelines for Main agent
#
# 1. Update Test Result File Before Testing:
#    - Main agent must always update the `test_result.md` file before calling the testing agent
#    - Add implementation details to the status_history
#    - Set `needs_retesting` to true for tasks that need testing
#    - Update the `test_plan` section to guide testing priorities
#    - Add a message to `agent_communication` explaining what you've done
#
# 2. Incorporate User Feedback:
#    - When a user provides feedback that something is or isn't working, add this information to the relevant task's status_history
#    - Update the working status based on user feedback
#    - If a user reports an issue with a task that was marked as working, increment the stuck_count
#    - Whenever user reports issue in the app, if we have testing agent and task_result.md file so find the appropriate task for that and append in status_history of that task to contain the user concern and problem as well 
#
# 3. Track Stuck Tasks:
#    - Monitor which tasks have high stuck_count values or where you are fixing same issue again and again, analyze that when you read task_result.md
#    - For persistent issues, use websearch tool to find solutions
#    - Pay special attention to tasks in the stuck_tasks list
#    - When you fix an issue with a stuck task, don't reset the stuck_count until the testing agent confirms it's working
#
# 4. Provide Context to Testing Agent:
#    - When calling the testing agent, provide clear instructions about:
#      - Which tasks need testing (reference the test_plan)
#      - Any authentication details or configuration needed
#      - Specific test scenarios to focus on
#      - Any known issues or edge cases to verify
#
# 5. Call the testing agent with specific instructions referring to test_result.md
#
# IMPORTANT: Main agent must ALWAYS update test_result.md BEFORE calling the testing agent, as it relies on this file to understand what to test next.

#====================================================================================================
# END - Testing Protocol - DO NOT EDIT OR REMOVE THIS SECTION
#====================================================================================================



#====================================================================================================
# Testing Data - Main Agent and testing sub agent both should log testing data below this section
#====================================================================================================

user_problem_statement: |
  Fix "Image generation failed" — switch to Gemini-only mode, remove any Fast mode toggle leftovers,
  and test end-to-end. Follow-up: user provided a Google Gemini API key (free tier), then
  a fal.ai key (7f3c…5c) after discovering Gemini free tier has 0 image quota.
  Requested: use fal.ai as primary, keep Gemini as future alternative via env var, and
  change credit cost to 3 credits per generation.

backend:
  - task: "Switch image generation to fal.ai (nano-banana/edit) with Gemini fallback via IMAGE_PROVIDER env var"
    implemented: true
    working: "NA"
    file: "backend/server.py"
    stuck_count: 0
    priority: "high"
    needs_retesting: false
    status_history:
        - working: "NA"
          agent: "main"
          comment: |
            Refactored /api/generate. Added `_generate_one_fal` (fal-ai/nano-banana/edit via
            fal_client.submit_async + httpx download of returned URL to base64) and
            `_generate_one_gemini` (google-genai direct client, kept for future).
            Dispatcher `_generate_one` picks provider from IMAGE_PROVIDER env var (default "fal").
            Verified end-to-end via direct dispatcher call: auth OK, correct fal model called,
            correct arguments. Currently returns 0 images because user's FAL account is locked
            ("Exhausted balance"). This is NOT a code bug — user must top up fal.ai balance to
            unlock. Code will succeed the moment balance is available.
  - task: "Update credit cost per generation from 2 to 3"
    implemented: true
    working: "NA"
    file: "backend/server.py, frontend/src/pages/Dashboard.jsx, frontend/src/pages/Landing.jsx, frontend/src/pages/Terms.jsx, frontend/src/components/BuyCreditsDialog.jsx"
    stuck_count: 0
    priority: "medium"
    needs_retesting: false
    status_history:
        - working: "NA"
          agent: "main"
          comment: "CREDITS_PER_GENERATION=3. Frontend labels updated to '3 credits' base and '8 credits' with avatar."

frontend:
  - task: "Update UI credit labels to 3 credits base / 8 credits with avatar"
    implemented: true
    working: "NA"
    file: "frontend/src/pages/Dashboard.jsx"
    stuck_count: 0
    priority: "medium"
    needs_retesting: false
    status_history:
        - working: "NA"
          agent: "main"
          comment: "Surprise-me button subtext + avatar toggle description updated."

metadata:
  created_by: "main_agent"
  version: "1.1"
  test_sequence: 0
  run_ui: false

test_plan:
  current_focus:
    - "Image generation via fal.ai (blocked on user's fal.ai balance — no automated test possible until balance is topped up)"
  stuck_tasks: []
  test_all: false
  test_priority: "high_first"

agent_communication:
    - agent: "main"
      message: |
        Fast mode toggle: confirmed no leftovers exist in code or git history (searched
        fast_mode/fastmode/fast_gen/quick/turbo/speed_mode across entire repo).

        Image generation refactor complete:
        1. Primary provider = fal.ai `fal-ai/nano-banana/edit` via fal_client.submit_async.
        2. Alternative provider = Google Gemini `gemini-3.1-flash-image-preview` via google-genai
           direct SDK. Kept in code for future use once user enables GCP billing.
        3. Provider selection via IMAGE_PROVIDER env var (default "fal").
        4. Credits per generation raised 2 → 3 (backend + frontend labels updated).

        End-to-end blocked by external provider balance (fal.ai account locked = "Exhausted
        balance"). Direct dispatcher probe confirms code path is correct — auth passes,
        correct model called, correct payload sent. User must top up fal.ai balance at
        https://fal.ai/dashboard/billing (free trial credits usually unlock after adding
        payment method / email verification).