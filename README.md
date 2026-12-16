<div align="center">

# Holiday Helper

### Holiday management application

**Connor & Sally**

![Backend](https://img.shields.io/badge/Backend-.NET_10-512BD4)
![Frontend](https://img.shields.io/badge/Frontend-React-61DAFB)
![Database](https://img.shields.io/badge/Database-SQL_Server-CC2927)
![CI](https://img.shields.io/badge/CI-GitHub_Actions-2088FF)
![Testing](https://img.shields.io/badge/Testing-xUnit_%7C_Playwright-25A162)

</div>

---

## About the Project

Holiday Helper is a holiday management application consisting of a React client, an ASP.NET Core Web API and a Microsoft SQL Server database.

The project focuses on providing holiday-related workflows while applying sound practices in application architecture, authentication and authorization, database management, testing, version control and project collaboration.

## Tech Stack

### Backend
- ASP.NET Core Web API (.NET 10)
- C#
- JWT Bearer authentication
- ASP.NET Core Identity password hashing
- `System.IdentityModel.Tokens.Jwt`

### Frontend
- React 19
- TypeScript
- Bun
- React Router
- Axios

### Database and data access
- Microsoft SQL Server
- linq2db
- Microsoft.Data.SqlClient
- SQL Server database migrations

### Development and infrastructure
- Git and GitHub
- GitHub Actions
- xUnit
- Playwright
- .NET CLI and Bun CLI

## Application Architecture

The application is divided into three main parts:

- **Client application:** Presents the user interface and communicates with the backend API.
- **Backend API:** Handles requests, application logic, input validation, authentication and authorization.
- **Database:** Stores persistent application data in Microsoft SQL Server. SQL migrations manage schema changes.

```text
              ┌─────────────────────┐
              │     Client App      │
              │    User Interface   │
              └──────────┬──────────┘
                         │ HTTP requests
                         ▼
              ┌─────────────────────┐
              │     Backend API     │
              │  Business logic     │
              │  Validation         │
              │  Authorization      │
              └──────────┬──────────┘
                         │ Database queries
                         ▼
              ┌─────────────────────┐
              │    SQL Server       │
              │   Persistent data   │
              └─────────────────────┘
```

## Features and Functionality

Holiday Helper provides a client application and backend API for managing holiday-related information and workflows. The application also includes functionality for authorised auditors to manage relevant schemas.

Access to application functionality is controlled through authentication and authorization. The backend is responsible for enforcing access restrictions; frontend visibility alone is not treated as an authorization boundary.

## Authentication and Authorization

The application uses JWT Bearer authentication. Password handling uses ASP.NET Core Identity password hashing.

Authorization follows the principle of least privilege:

- Users must be authenticated before accessing protected functionality.
- Access to protected operations is restricted according to the user's assigned permissions.
- Authorization is enforced by the backend API, not only by hiding pages or controls in the frontend.
- Incoming data is validated before it is processed or stored.
- Administrative and other privileged operations are restricted to authorised users.

## Database

The application uses Microsoft SQL Server. Database schema changes are managed through SQL migrations, which provide a repeatable way to create and modify tables and relationships across environments.

Do not commit passwords, credentials, connection strings containing secrets, API keys or other sensitive configuration to the repository. Supply environment-specific configuration securely.

## Testing

The project uses the following testing tools and approaches:

| Tool / area | Purpose |
|---|---|
| xUnit | Backend unit tests |
| Playwright | End-to-end browser testing |
| Integration testing | Verify interactions between application components |
| API testing | Verify endpoints, responses and validation |
| Authorization testing | Verify access restrictions |
| Manual testing | Verify application behaviour through the user interface |

Tests should be run against the version being submitted. The test tools listed above describe the project's testing setup; this README does not claim a particular test count or pass rate.

## Current Project Status

The core application functionality has been implemented. The project includes a React client, an ASP.NET Core API, SQL Server database migrations, authentication and authorization, and a GitHub Actions workflow.

The project was developed within a limited timeframe, so not every planned enhancement was completed. Potential improvements are described in [Further Development](#further-development).

## Local Development Setup

The project requires the .NET 10 SDK, Bun, Git and Microsoft SQL Server.

Configure the SQL Server connection for your local environment using the application's supported configuration mechanism. Apply the SQL migrations in the order provided by the project before running the application.

Start the backend from its API project directory using the .NET CLI. Install the frontend dependencies with Bun and use the development script defined in the frontend `package.json` to start the client.

Do not commit passwords, credentials, connection strings containing secrets, API keys or other sensitive configuration to the repository.

## GitHub Project Management

GitHub was used for version control, issue tracking, pull requests and development planning. Issues were used to break work into manageable tasks, while the project board provided an overview of development progress.

Pull requests and code reviews helped structure changes before integration. GitHub Actions was used to automate CI checks.

## Sustainability and Lighthouse Evaluation

Google Lighthouse was used to evaluate the client application and identify opportunities to improve performance, accessibility, best practices and SEO.

The available Lighthouse report for `/accountant` recorded the following scores:

| Category | Score |
|---|---:|
| Performance | 72 |
| Accessibility | 94 |
| Best Practices | 100 |
| SEO | 83 |

The report identified opportunities involving browser caching, render-blocking requests, image delivery, unused and unminified JavaScript, unused CSS, image dimensions, color contrast, the page meta description and `robots.txt`.

These results are an evaluation of the measured page at the time of the report; they should not be interpreted as a before-and-after comparison.

## Known Issues and Limitations

The Lighthouse evaluation identified the following items for the measured accountant page:

- Performance score of 72, with opportunities to improve caching, JavaScript delivery and image optimization.
- Insufficient contrast for at least one foreground/background color combination.
- Missing meta description.
- Invalid `robots.txt` according to Lighthouse.

The Lighthouse report is a point-in-time automated assessment. It does not establish that every issue across the entire application has been identified. Private application pages should not be made publicly indexable merely to improve the SEO score.

## Further Development

Potential areas for future improvement include:

- Expanding unit and integration test coverage, particularly for authorization and edge cases.
- Reviewing protected endpoints and access-control rules.
- Improving client-side feedback, error handling and validation.
- Addressing the remaining Lighthouse performance recommendations.
- Continuing to improve database consistency and migration testing.
- Expanding API documentation and local setup instructions.
- Adding production monitoring and diagnostics.
- Continuing accessibility testing and improvements.

These are possible future improvements, not claims that the work has already been completed.

## Use of AI

AI tools were used as supporting tools during development. They helped with problem-solving, understanding unfamiliar concepts, reviewing implementation approaches, identifying potential edge cases, planning tasks and preparing documentation.

The AI tools used were:

- ChatGPT (OpenAI)
- Claude (Anthropic)

ChatGPT also assisted with SQL Server migration work, including adapting migration-related code when the project moved to Microsoft SQL Server. AI assistance was also used when structuring frontend styles and preparing project documentation.

AI suggestions and generated content were reviewed by the developers. The developers remained responsible for implementation decisions, testing and verification.

## Challenges and Reflections

Developing Holiday Helper involved integrating the frontend, backend, database and authorization mechanisms. Database migrations required particular attention to ensure compatibility with SQL Server.

Working within a limited development period made prioritisation important. Although not every planned improvement was completed, the core functionality was implemented. The project highlighted the importance of focusing on essential requirements before spending time on smaller details.

GitHub Issues, pull requests and the project board helped structure the work and track progress. Setting up and using these tools involved a learning curve, but the workflow provided useful insight into collaborative development and automation.

### What we learned

Through the project, we gained experience with:

- Structuring and developing a larger application.
- Connecting a frontend to a backend API.
- Database design and migrations.
- Implementing authentication and authorization.
- Working collaboratively with Git and GitHub.
- Reviewing and testing changes before integration.
- Configuring pull request workflows and GitHub Actions.
- Using AI as a supporting development tool.
- Prioritising requirements under time constraints.

## References

- [Microsoft Learn](https://learn.microsoft.com/)
- [ASP.NET Core documentation](https://learn.microsoft.com/en-us/aspnet/core/)
- [Microsoft SQL Server documentation](https://learn.microsoft.com/en-us/sql/sql-server/)
- [Git documentation](https://git-scm.com/doc)
- [GitHub documentation](https://docs.github.com/)
- [Google Lighthouse documentation](https://developer.chrome.com/docs/lighthouse/overview/)
- [OpenAI](https://openai.com/)

---

<div align="center">

**Holiday Helper**

*Connor & Sally*

</div>