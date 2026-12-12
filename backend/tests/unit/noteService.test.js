const { expect } = require('chai');
const sinon = require('sinon');
const noteService = require('../../src/services/noteService');
const noteRepository = require('../../src/repositories/noteRepository');
const activityRepository = require('../../src/repositories/activityRepository');
const socketServer = require('../../src/realtime/socketServer');
const { BadRequestError, NotFoundError } = require('../../src/errors/AppError');

describe('noteService Unit Tests', () => {
  afterEach(() => {
    sinon.restore();
  });

  it('sanitizes dangerous script tags and extracts plain text', () => {
    const { html, plainText } = noteService.prepareNoteContent(
      '<h1>Title</h1><p>Safe <b>text</b></p><script>alert("xss")</script>'
    );

    expect(html).to.include('<h1>Title</h1>');
    expect(html).to.include('<b>text</b>');
    expect(html).to.not.include('<script>');
    expect(plainText).to.equal('TitleSafe text');
  });

  it('normalizes, lowercases, and deduplicates tags', () => {
    const tags = noteService.normalizeTags([' Work ', 'work', 'React', '']);
    expect(tags).to.deep.equal(['work', 'react']);
  });

  it('creates a note, logs activity, and emits socket event', async () => {
    const mockNote = {
      id: 'note-1',
      userId: 'u1',
      title: 'Sprint Notes',
      content: '<p>Details</p>',
      plainText: 'Details',
      category: 'Work',
      tags: ['sprint'],
      color: '#ffffff',
      status: 'active',
      isPinned: true,
    };

    sinon.stub(noteRepository, 'create').resolves(mockNote);
    sinon.stub(activityRepository, 'record').resolves();
    const emitStub = sinon.stub(socketServer, 'emitToUser');

    const created = await noteService.createNote('u1', {
      title: 'Sprint Notes',
      content: '<p>Details</p>',
      category: 'Work',
      tags: ['sprint'],
      isPinned: true,
    });

    expect(created).to.deep.equal(mockNote);
    expect(emitStub.calledOnceWithExactly('u1', 'note:created', mockNote)).to.be.true;
  });

  it('throws BadRequestError when creating a note without title', async () => {
    let caught;
    try {
      await noteService.createNote('u1', { title: '   ', content: '<p>Body</p>' });
    } catch (err) {
      caught = err;
    }
    expect(caught).to.be.instanceOf(BadRequestError);
  });

  it('throws NotFoundError when updating a non-existent note', async () => {
    sinon.stub(noteRepository, 'findByIdAndUser').resolves(null);

    let caught;
    try {
      await noteService.updateNote('u1', 'missing-id', { title: 'Updated' });
    } catch (err) {
      caught = err;
    }
    expect(caught).to.be.instanceOf(NotFoundError);
  });

  it('exports notes in JSON and Markdown formats', async () => {
    sinon.stub(noteRepository, 'findAllByUser').resolves([
      {
        title: 'First Note',
        content: '<p>Body text</p>',
        plainText: 'Body text',
        category: 'General',
        tags: ['tag1'],
        color: '#ffffff',
        status: 'active',
        isPinned: false,
      },
    ]);

    const jsonExport = await noteService.exportNotes('u1', 'json');
    expect(jsonExport.filename).to.equal('notes-export.json');
    expect(JSON.parse(jsonExport.payload).count).to.equal(1);

    const mdExport = await noteService.exportNotes('u1', 'markdown');
    expect(mdExport.filename).to.equal('notes-export.md');
    expect(mdExport.payload).to.include('# First Note');
  });

  it('imports valid notes batch and rejects empty input', async () => {
    sinon.stub(noteRepository, 'create').callsFake(async (data) => data);
    sinon.stub(activityRepository, 'record').resolves();
    sinon.stub(socketServer, 'emitToUser');

    const imported = await noteService.importNotes('u1', [{ title: 'Imported Note', content: '<p>Hi</p>' }]);
    expect(imported).to.have.lengthOf(1);
    expect(imported[0].title).to.equal('Imported Note');

    let caught;
    try {
      await noteService.importNotes('u1', []);
    } catch (err) {
      caught = err;
    }
    expect(caught).to.be.instanceOf(BadRequestError);
  });
});
