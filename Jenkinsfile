pipeline {
    agent any

    environment {
        BACKEND_IMAGE  = 'form-backend'
        FRONTEND_IMAGE = 'form-frontend'
    }

    stages {
        stage('Backend - Test') {
            agent {
                docker {
                    image 'python:3.12-slim'
                    reuseNode true
                }
            }
            steps {
                sh 'HOME=/tmp pip install --no-cache-dir -r backend/requirements.txt'
                sh 'python -m py_compile backend/main.py'
            }
        }

        stage('Frontend - Build') {
            agent {
                docker {
                    image 'node:20-alpine'
                    reuseNode true
                }
            }
            steps {
                dir('frontend') {
                    sh 'HOME=/tmp npm install'
                    sh 'HOME=/tmp npm run build'
                }
            }
        }

        stage('Build Docker Images') {
            steps {
                sh 'docker build -t $BACKEND_IMAGE ./backend'
                sh 'docker build -t $FRONTEND_IMAGE ./frontend'
            }
        }

        stage('Smoke Test') {
            steps {
                sh '''
                    docker run -d --rm --name backend-smoke -p 18000:8000 $BACKEND_IMAGE
                    sleep 8
                    curl -sf http://localhost:18000/health
                    curl -sf -X POST http://localhost:18000/submit \
                        -H "Content-Type: application/json" \
                        -d '{"name":"ci","email":"ci@test.com","age":30,"message":"smoke test"}'
                    docker stop backend-smoke
                '''
            }
        }
    }

    post {
        always {
            sh 'docker stop backend-smoke || true'
            cleanWs()
        }
    }
}
