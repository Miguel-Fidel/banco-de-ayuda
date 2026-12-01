# Etapa 1: compilar Angular
FROM node:24 AS front
WORKDIR /f
COPY frontend/package*.json ./
RUN npm ci
COPY frontend/ ./
RUN npx ng build --configuration production

# Etapa 2: compilar el backend .NET
FROM mcr.microsoft.com/dotnet/sdk:10.0 AS back
WORKDIR /b
COPY backend/*.csproj ./
RUN dotnet restore
COPY backend/ ./
RUN dotnet publish -c Release -o /out

# Etapa 3: imagen final
FROM mcr.microsoft.com/dotnet/aspnet:10.0
WORKDIR /app
COPY --from=back /out ./
COPY --from=front /f/dist/frontend/browser ./wwwroot
ENTRYPOINT ["dotnet", "BancoAyuda.Api.dll"]