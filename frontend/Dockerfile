
# BASE IMAGE - NGINX
FROM nginx:stable-alpine

# REMOVE DEFAULT WEBSITE
RUN rm -rf /usr/share/nginx/html/*

# COPY CUSTOM NGINX CONFIGURATION
COPY nginx.conf /etc/nginx/conf.d/default.conf

# COPY REACT PRODUCTION BUILD
COPY dist/ /usr/share/nginx/html/

# EXPOSE HTTP PORT
EXPOSE 80

# START NGINX
CMD ["nginx", "-g", "daemon off;"]
