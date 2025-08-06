# Deployment Guide

This guide will help you deploy the AI Mental Health Companion application to production.

## Prerequisites

Before deploying, make sure you have:

1. **MongoDB Atlas Account** - For the database
2. **OpenAI API Key** - For the AI chatbot functionality
3. **Vercel Account** - For frontend deployment (free tier available)
4. **Render/Railway Account** - For backend deployment (free tier available)

## Step 1: Database Setup (MongoDB Atlas)

1. **Create MongoDB Atlas Account**
   - Go to [MongoDB Atlas](https://www.mongodb.com/atlas)
   - Sign up for a free account
   - Create a new cluster (M0 Free tier is sufficient)

2. **Configure Database Access**
   - Go to Security → Database Access
   - Create a new database user with read/write permissions
   - Save the username and password

3. **Configure Network Access**
   - Go to Security → Network Access
   - Add IP Address: `0.0.0.0/0` (allows access from anywhere)
   - Or add specific IP addresses for better security

4. **Get Connection String**
   - Go to Clusters → Connect
   - Choose "Connect your application"
   - Copy the connection string
   - Replace `<password>` with your database user password

## Step 2: OpenAI API Setup

1. **Get OpenAI API Key**
   - Go to [OpenAI Platform](https://platform.openai.com/)
   - Sign up or log in
   - Go to API Keys section
   - Create a new API key
   - Save the key securely

## Step 3: Backend Deployment (Render)

1. **Prepare Backend**
   - Push your code to GitHub
   - Make sure the `server` folder contains all backend files

2. **Deploy on Render**
   - Go to [Render](https://render.com/)
   - Sign up and connect your GitHub account
   - Click "New Web Service"
   - Connect your repository
   - Configure the service:
     - **Name**: `ai-mental-health-backend`
     - **Root Directory**: `server`
     - **Runtime**: `Node`
     - **Build Command**: `npm install`
     - **Start Command**: `npm start`
     - **Environment**: `Node 18` or higher

3. **Add Environment Variables**
   - Go to Environment section
   - Add the following variables:
     ```
     MONGODB_URI=your_mongodb_atlas_connection_string
     JWT_SECRET=your_super_secret_jwt_key_here_make_it_long_and_random
     OPENAI_API_KEY=sk-your-openai-api-key-here
     NODE_ENV=production
     ```

4. **Deploy**
   - Click "Create Web Service"
   - Wait for deployment to complete
   - Note the service URL (e.g., `https://your-app.onrender.com`)

## Step 4: Frontend Deployment (Vercel)

1. **Prepare Frontend**
   - Make sure your frontend code is in the `client` folder
   - Update the API base URL in `client/src/services/api.js` if needed

2. **Deploy on Vercel**
   - Go to [Vercel](https://vercel.com/)
   - Sign up and connect your GitHub account
   - Click "New Project"
   - Import your repository
   - Configure the project:
     - **Framework Preset**: `Vite`
     - **Root Directory**: `client`
     - **Build Command**: `npm run build`
     - **Output Directory**: `dist`

3. **Add Environment Variables** (if needed)
   - Go to Settings → Environment Variables
   - Add any frontend-specific environment variables

4. **Deploy**
   - Click "Deploy"
   - Wait for deployment to complete
   - Note the deployment URL

## Step 5: Update Frontend API Configuration

1. **Update API Base URL**
   - In your frontend code, update the API base URL to point to your backend
   - In `client/src/services/api.js`, change the baseURL to your Render service URL

2. **Update CORS Configuration**
   - In your backend `server.js`, update the CORS origin to include your Vercel domain

## Step 6: Domain Configuration (Optional)

1. **Custom Domain Setup**
   - In Vercel: Go to your project → Settings → Domains
   - Add your custom domain
   - Follow the DNS configuration instructions

2. **SSL Certificate**
   - Vercel and Render provide automatic SSL certificates
   - No additional configuration needed

## Step 7: Testing

1. **Test the Application**
   - Visit your frontend URL
   - Test user registration and login
   - Test the AI chatbot functionality
   - Test mood tracking and journal features

2. **Monitor Logs**
   - Check Render logs for backend issues
   - Check Vercel logs for frontend issues
   - Monitor MongoDB Atlas for database performance

## Environment Variables Reference

### Backend (.env)
```env
MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/mental-health-app?retryWrites=true&w=majority
JWT_SECRET=your_super_secret_jwt_key_here_make_it_long_and_random
OPENAI_API_KEY=sk-your-openai-api-key-here
PORT=5000
NODE_ENV=production
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100
```

### Frontend (if needed)
```env
VITE_API_URL=https://your-backend-url.onrender.com
```

## Security Considerations

1. **Environment Variables**
   - Never commit `.env` files to version control
   - Use strong, unique JWT secrets
   - Rotate API keys regularly

2. **Database Security**
   - Use strong database passwords
   - Restrict network access when possible
   - Enable MongoDB Atlas security features

3. **API Security**
   - Implement rate limiting
   - Use HTTPS in production
   - Validate all user inputs

## Monitoring and Maintenance

1. **Health Checks**
   - Set up health check endpoints
   - Monitor application uptime
   - Set up alerts for downtime

2. **Performance Monitoring**
   - Monitor API response times
   - Track database performance
   - Monitor OpenAI API usage

3. **Backup Strategy**
   - Set up automated database backups
   - Regular code backups
   - Document recovery procedures

## Troubleshooting

### Common Issues

1. **CORS Errors**
   - Check CORS configuration in backend
   - Ensure frontend URL is in allowed origins

2. **Database Connection Issues**
   - Verify MongoDB Atlas network access
   - Check connection string format
   - Ensure database user has correct permissions

3. **OpenAI API Errors**
   - Verify API key is correct
   - Check API usage limits
   - Ensure proper error handling

4. **Build Failures**
   - Check Node.js version compatibility
   - Verify all dependencies are installed
   - Check for syntax errors

### Support Resources

- [MongoDB Atlas Documentation](https://docs.atlas.mongodb.com/)
- [OpenAI API Documentation](https://platform.openai.com/docs/)
- [Render Documentation](https://render.com/docs)
- [Vercel Documentation](https://vercel.com/docs)

## Cost Optimization

1. **Free Tier Limits**
   - Render: 750 hours/month free
   - Vercel: Unlimited static sites
   - MongoDB Atlas: 512MB storage free
   - OpenAI: Pay per usage

2. **Scaling Considerations**
   - Monitor usage and upgrade when needed
   - Consider caching strategies
   - Optimize database queries

## Next Steps

After successful deployment:

1. Set up monitoring and alerting
2. Implement user analytics
3. Add more features and improvements
4. Consider implementing a CDN
5. Set up automated testing
6. Plan for scaling as user base grows

---

**Note**: This deployment guide assumes you're using the recommended hosting providers. You can adapt these instructions for other platforms like Heroku, AWS, or DigitalOcean. 