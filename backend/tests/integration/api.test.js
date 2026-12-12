const { expect } = require('chai');
const sinon = require('sinon');
const request = require('supertest');
const jwt = require('jsonwebtoken');
const app = require('../../src/app');
const env = require('../../src/config/env');
const db = require('../../src/config/database');
const noteService = require('../../src/services/noteService');
const authService = require('../../src/services/authService');

describe('Backend REST API Integration Tests (Controllers & Routes)', () => {
  let validToken;

  beforeEach(() => {
    validToken = jwt.sign({ sub: 'u1', email: 'test@example.com', name: 'Test User' }, env.jwt.secret);
  });

  afterEach(() => {
    sinon.restore();
  });

  it('GET /api/health returns service and database status', async () => {
    sinon.stub(db, 'checkConnection').resolves(true);

    const res = await request(app).get('/api/health');

    expect(res.status).to.equal(200);
    expect(res.body.success).to.be.true;
    expect(res.body.database).to.equal('connected');
  });

  it('POST /api/auth/register creates user and returns 201', async () => {
    sinon.stub(authService, 'register').resolves({
      user: { id: 'u1', name: 'Test User', email: 'test@example.com' },
      token: 'jwt-token',
    });

    const res = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Test User', email: 'test@example.com', password: 'password123' });

    expect(res.status).to.equal(201);
    expect(res.body.success).to.be.true;
    expect(res.body.data.token).to.equal('jwt-token');
  });

  it('POST /api/auth/login authenticates user and returns 200', async () => {
    sinon.stub(authService, 'login').resolves({
      user: { id: 'u1', name: 'Test User', email: 'test@example.com' },
      token: 'jwt-login-token',
    });

    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'test@example.com', password: 'password123' });

    expect(res.status).to.equal(200);
    expect(res.body.data.token).to.equal('jwt-login-token');
  });

  it('GET /api/auth/me returns authenticated user profile and stats', async () => {
    sinon.stub(authService, 'getProfile').resolves({
      user: { id: 'u1', name: 'Test User', email: 'test@example.com' },
      stats: { totalNotes: 3, pinnedNotes: 1, completedNotes: 1 },
      recentActivity: [],
    });

    const res = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${validToken}`);

    expect(res.status).to.equal(200);
    expect(res.body.data.stats.totalNotes).to.equal(3);
  });

  it('PATCH /api/auth/profile updates user display info', async () => {
    sinon.stub(authService, 'updateProfile').resolves({
      id: 'u1',
      name: 'Updated User',
      email: 'test@example.com',
      avatarColor: '#10b981',
    });

    const res = await request(app)
      .patch('/api/auth/profile')
      .set('Authorization', `Bearer ${validToken}`)
      .send({ name: 'Updated User', avatarColor: '#10b981' });

    expect(res.status).to.equal(200);
    expect(res.body.data.user.name).to.equal('Updated User');
  });

  it('POST /api/auth/logout logs user out', async () => {
    sinon.stub(authService, 'logout').resolves();

    const res = await request(app)
      .post('/api/auth/logout')
      .set('Authorization', `Bearer ${validToken}`);

    expect(res.status).to.equal(200);
    expect(res.body.success).to.be.true;
  });

  it('GET /api/notes rejects unauthenticated requests with 401', async () => {
    const res = await request(app).get('/api/notes');
    expect(res.status).to.equal(401);
    expect(res.body.success).to.be.false;
    expect(res.body.error.code).to.equal('UNAUTHORIZED');
  });

  it('GET /api/notes returns user notes when authenticated', async () => {
    sinon.stub(noteService, 'listNotes').resolves([
      { id: 'n1', title: 'Test Note', content: '<p>Hello</p>', tags: ['demo'] },
    ]);

    const res = await request(app)
      .get('/api/notes')
      .set('Authorization', `Bearer ${validToken}`);

    expect(res.status).to.equal(200);
    expect(res.body.success).to.be.true;
    expect(res.body.count).to.equal(1);
    expect(res.body.data[0].title).to.equal('Test Note');
  });

  it('GET /api/notes/:id returns a single note', async () => {
    sinon.stub(noteService, 'getNoteById').resolves({
      id: 'n1',
      title: 'Single Note',
      content: '<p>Details</p>',
    });

    const res = await request(app)
      .get('/api/notes/n1')
      .set('Authorization', `Bearer ${validToken}`);

    expect(res.status).to.equal(200);
    expect(res.body.data.id).to.equal('n1');
  });

  it('POST /api/notes creates a note and returns 201', async () => {
    sinon.stub(noteService, 'createNote').resolves({
      id: 'n2',
      title: 'Created Note',
      content: '<p>Body</p>',
    });

    const res = await request(app)
      .post('/api/notes')
      .set('Authorization', `Bearer ${validToken}`)
      .send({ title: 'Created Note', content: '<p>Body</p>' });

    expect(res.status).to.equal(201);
    expect(res.body.data.id).to.equal('n2');
  });

  it('PUT /api/notes/:id updates a note and returns 200', async () => {
    sinon.stub(noteService, 'updateNote').resolves({
      id: 'n1',
      title: 'Updated Note',
      status: 'completed',
    });

    const res = await request(app)
      .put('/api/notes/n1')
      .set('Authorization', `Bearer ${validToken}`)
      .send({ title: 'Updated Note', status: 'completed' });

    expect(res.status).to.equal(200);
    expect(res.body.data.status).to.equal('completed');
  });

  it('DELETE /api/notes/:id deletes a note and returns 200', async () => {
    sinon.stub(noteService, 'deleteNote').resolves();

    const res = await request(app)
      .delete('/api/notes/n1')
      .set('Authorization', `Bearer ${validToken}`);

    expect(res.status).to.equal(200);
    expect(res.body.success).to.be.true;
  });

  it('GET /api/notes/export returns downloadable export file', async () => {
    sinon.stub(noteService, 'exportNotes').resolves({
      contentType: 'application/json; charset=utf-8',
      filename: 'notes-export.json',
      payload: JSON.stringify({ count: 1, notes: [{ title: 'Exported' }] }),
    });

    const res = await request(app)
      .get('/api/notes/export?format=json')
      .set('Authorization', `Bearer ${validToken}`);

    expect(res.status).to.equal(200);
    expect(res.headers['content-disposition']).to.include('notes-export.json');
  });

  it('POST /api/notes/import imports notes batch and returns 201', async () => {
    sinon.stub(noteService, 'importNotes').resolves([{ id: 'n3', title: 'Imported' }]);

    const res = await request(app)
      .post('/api/notes/import')
      .set('Authorization', `Bearer ${validToken}`)
      .send({ notes: [{ title: 'Imported', content: '<p>Body</p>' }] });

    expect(res.status).to.equal(201);
    expect(res.body.count).to.equal(1);
  });

  it('GET /api/unknown returns 404 from global error handler', async () => {
    const res = await request(app).get('/api/unknown-route');
    expect(res.status).to.equal(404);
    expect(res.body.error.code).to.equal('NOT_FOUND');
  });
});
