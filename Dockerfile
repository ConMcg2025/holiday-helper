FROM oven/bun:1-alpine AS frontend
WORKDIR /src/client
COPY client/package.json client/bun.lock ./
RUN bun install --frozen-lockfile
COPY client/ ./
ENV NODE_ENV=production
RUN bun run build --define 'process.env.NODE_ENV="production"'

FROM mcr.microsoft.com/dotnet/sdk:10.0 AS backend
WORKDIR /src
COPY server/ ./server/
RUN dotnet publish server/API/API.csproj -c Release -o /publish /p:UseAppHost=false

FROM mcr.microsoft.com/dotnet/aspnet:10.0 AS runtime
WORKDIR /app
COPY --from=backend /publish/ ./
COPY --from=frontend /src/client/dist/ ./wwwroot/
ENV ASPNETCORE_ENVIRONMENT=Production \
    ASPNETCORE_HTTP_PORTS=3000 \
    Deployment__BehindHttpsProxy=true
EXPOSE 3000
USER $APP_UID
ENTRYPOINT ["dotnet", "API.dll"]
