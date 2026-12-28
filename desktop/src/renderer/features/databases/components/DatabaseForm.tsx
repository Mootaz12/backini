import { useRef, useState, type SubmitEvent } from 'react';
import {
  DATABASE_ENGINES,
  DATABASE_HOST_MAX_LENGTH,
  DATABASE_NAME_MAX_LENGTH,
  DATABASE_PASSWORD_MAX_LENGTH,
} from '@backini/shared';
import { Button, ButtonVariant, Field, FieldType } from '@/components';
import { useTags } from '@/features/tags/hooks';
import { ENGINE_OPTIONS, ENGINE_TEXTS, SSL_MODE_OPTIONS } from '../constants';
import {
  canTest,
  isFile,
  toFormatOptions,
  toFormValues,
  toTagId,
  withEngine,
} from '../helpers';
import {
  useChooseFile,
  useChooseFolder,
  useDefaultFolder,
  useSaveDatabase,
  useTestConnection,
} from '../hooks';
import { ConnectionTestDialog } from './ConnectionTestDialog';
import { PathField } from './PathField';
import type { DatabaseFormProps, DatabaseFormValues } from '../types';

export function DatabaseForm({
  database,
  onShowTags,
  onSaved,
  onClose,
}: DatabaseFormProps) {
  const [initial] = useState(() => toFormValues(database));
  const [values, setValues] = useState(initial);
  const save = useSaveDatabase(initial, database?.id);
  const test = useTestConnection(database?.id);
  const file = useChooseFile();
  const folder = useChooseFolder();
  const { data: defaultFolder } = useDefaultFolder();
  const folderButton = useRef<HTMLButtonElement>(null);
  const texts = ENGINE_TEXTS[values.engine];
  const isFileEngine = isFile(values.engine);
  const { nameMaxLength, userMaxLength } = DATABASE_ENGINES[values.engine];
  const isChoosing = file.isPending || folder.isPending;
  const isBusy = save.isPending || test.isPending;
  const error = save.error ?? test.error ?? file.error ?? folder.error;
  const { data: tags, error: tagsError } = useTags();
  const tagId = toTagId(values.tagId, database?.tag.id, tags);
  const tagOptions = (tags ?? (database ? [database.tag] : [])).map(
    ({ id, name }) => ({ value: id, label: name }),
  );
  const tagHint =
    tagsError?.message ?? (tags?.length === 0 ? 'Add a tag first.' : undefined);

  const change = (patch: Partial<DatabaseFormValues>) => {
    setValues((current) => ({ ...current, ...patch }));
    // A result only holds for the values it was given.
    test.reset();
  };

  /* Adding one, nothing is saved yet anyway. */
  const isUnsaved = (field: 'databaseName' | 'backupFolder') =>
    Boolean(database) && values[field] !== initial[field];

  const chooseFile = () =>
    file.mutate(values.databaseName, {
      onSuccess: (databaseName) => databaseName && change({ databaseName }),
    });

  const chooseFolder = () =>
    folder.mutate(values.backupFolder, {
      onSuccess: (backupFolder) => backupFolder && change({ backupFolder }),
    });

  const clearFolder = () => {
    // The button clicked goes away with the folder.
    folderButton.current?.focus();
    change({ backupFolder: '' });
  };

  const submit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    /* The fields are about to be disabled, which would drop the focus. */
    event.nativeEvent.submitter?.focus();
    test.reset();
    save.mutate({ ...values, tagId }, { onSuccess: onSaved });
  };

  return (
    <>
      <form
        className="database-form"
        aria-labelledby="database-form-title"
        tabIndex={-1}
        onSubmit={submit}
        onKeyDown={(e) => e.key === 'Escape' && !save.isPending && onClose()}
      >
        <h2 id="database-form-title">
          {database ? `Edit ${database.name}` : 'Add a database'}
        </h2>
        <fieldset className="database-form-fields" disabled={save.isPending}>
          <Field
            label="Name"
            required
            autoFocus
            placeholder="Shop production"
            maxLength={DATABASE_NAME_MAX_LENGTH}
            value={values.name}
            onChange={(name) => change({ name })}
          />
          <Field
            label="Tag"
            type={FieldType.Select}
            options={tagOptions}
            hint={tagHint}
            value={tagId}
            onChange={(value) => change({ tagId: value })}
          />
          <Button onClick={onShowTags}>Manage tags</Button>
          <Field
            label="Engine"
            type={FieldType.Select}
            options={ENGINE_OPTIONS}
            value={values.engine}
            onChange={(engine) => change(withEngine(values, engine, initial))}
          />
          {!isFileEngine && (
            <div className="database-form-server">
              <Field
                label="Host"
                required
                maxLength={DATABASE_HOST_MAX_LENGTH}
                value={values.host}
                onChange={(host) => change({ host })}
              />
              <Field
                label="Port"
                type={FieldType.Number}
                required
                min={1}
                max={65535}
                value={values.port}
                onChange={(port) => change({ port })}
              />
            </div>
          )}
          {isFileEngine ? (
            <PathField
              label={texts.database}
              path={values.databaseName}
              isUnsaved={
                Boolean(values.databaseName) && isUnsaved('databaseName')
              }
              required
              onChange={(databaseName) => change({ databaseName })}
            >
              <Button isBusy={isChoosing} onClick={chooseFile}>
                Choose a file
              </Button>
            </PathField>
          ) : (
            <>
              <Field
                label={texts.database}
                required
                maxLength={nameMaxLength}
                value={values.databaseName}
                onChange={(databaseName) => change({ databaseName })}
              />
              <Field
                label="User"
                required
                maxLength={userMaxLength}
                value={values.username}
                onChange={(username) => change({ username })}
              />
              <Field
                label="Password"
                type={FieldType.Password}
                maxLength={DATABASE_PASSWORD_MAX_LENGTH}
                disabled={values.clearPassword}
                placeholder={
                  database?.hasPassword ? 'Leave empty to keep it' : 'Optional'
                }
                value={values.password}
                onChange={(password) => change({ password })}
              />
              {database?.hasPassword && (
                <Field
                  label="Remove the saved password"
                  type={FieldType.Checkbox}
                  value={values.clearPassword}
                  onChange={(clearPassword) => change({ clearPassword })}
                />
              )}
              <Field
                label="SSL encryption"
                type={FieldType.Select}
                options={SSL_MODE_OPTIONS}
                value={values.sslMode}
                onChange={(sslMode) => change({ sslMode })}
              />
            </>
          )}
          <Field
            label="Backup format"
            type={FieldType.Select}
            options={toFormatOptions(values.engine)}
            value={values.backupFormat}
            onChange={(backupFormat) => change({ backupFormat })}
          />
          <PathField
            label="Backup folder"
            path={values.backupFolder}
            emptyText={
              defaultFolder
                ? `Default: ${defaultFolder.folder}`
                : 'Default folder'
            }
            isUnsaved={isUnsaved('backupFolder')}
            onChange={(backupFolder) => change({ backupFolder })}
          >
            <Button
              ref={folderButton}
              isBusy={isChoosing}
              onClick={chooseFolder}
            >
              Choose a folder
            </Button>
            {values.backupFolder && (
              <Button isBusy={isChoosing} onClick={clearFolder}>
                Use the default
              </Button>
            )}
          </PathField>
          <Field
            label="Test each backup by restoring it"
            type={FieldType.Checkbox}
            hint={texts.testRestore}
            value={values.testRestore}
            onChange={(testRestore) => change({ testRestore })}
          />
        </fieldset>
        {error && (
          <p className="databases-error" role="alert">
            {error.message}
          </p>
        )}
        <p className="database-form-status" role="status">
          {isBusy && 'Connecting to the database…'}
        </p>
        <div className="database-form-actions">
          <Button
            type="submit"
            variant={ButtonVariant.Primary}
            disabled={!tagId || (isFileEngine && !values.databaseName)}
            isBusy={isBusy || isChoosing}
          >
            {database ? 'Save changes' : 'Add database'}
          </Button>
          <Button
            disabled={!canTest(values)}
            isBusy={isBusy}
            onClick={() => {
              save.reset();
              test.mutate(values);
            }}
          >
            Test connection
          </Button>
          <Button isBusy={save.isPending} onClick={onClose}>
            Cancel
          </Button>
        </div>
      </form>
      {test.data && (
        <ConnectionTestDialog result={test.data} onClose={test.reset} />
      )}
    </>
  );
}
